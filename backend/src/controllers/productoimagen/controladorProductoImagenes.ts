import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import ProductoImagen from '../../models/modeloProductoImagen.js';
import { errorResponse, successResponse } from '../../utils/sendResponses.js';
import { subirImagenDrive, eliminarImagenDrive, } from '../../services/googleDrive.service.js';
import { cargarTokens, oauth2Client } from '../../config/googleOAuth.js';
import { google } from 'googleapis';
import { Op, Transaction, UniqueConstraintError } from 'sequelize';

const ordenOcupado = async (
  productoId: number,
  orden: number,
  excluirId?: number
): Promise<boolean> => {
  const total = await ProductoImagen.count({
    where: excluirId
      ? { producto_id: productoId, imagen_orden: orden, imagen_id: { [Op.ne]: excluirId } }
      : { producto_id: productoId, imagen_orden: orden },
  });
  return total > 0;
};

const desmarcarPrincipales = async (
  productoId: number,
  excluirId: number,
  transaction?: Transaction
): Promise<void> => {
  await ProductoImagen.update(
    { imagen_principal: false },
    {
      where: { producto_id: productoId, imagen_id: { [Op.ne]: excluirId } },
      transaction,
    }
  );
};

const aBooleano = (v: unknown): boolean =>
  v === true || v === 'true' || v === 1 || v === '1';

// ---------- Listar todas las imágenes de UN producto (admin) ----------
export const obtenerImagenesPorProducto = async (req: Request, res: Response): Promise<Response> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const imagenes = await ProductoImagen.findAll({
      where: { producto_id: Number(req.query.producto_id) },
      attributes: ['imagen_id', 'producto_id', 'imagen_principal', 'imagen_orden', 'imagen_estado'],
      order: [['imagen_orden', 'ASC'], ['imagen_id', 'ASC']],
    });
    return res.json(successResponse(imagenes, 'Imágenes del producto'));
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Error al listar las imágenes del producto';
    return res.status(500).json(errorResponse(msg));
  }
};

// ---------- Subir (con validación de secuencia) ----------
export const subirCrearProductoImagen = async (req: Request, res: Response): Promise<Response> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  if (!req.file) {
    return res.status(400).json(errorResponse('Debes seleccionar una imagen'));
  }

  const { producto_id, imagen_principal, imagen_orden, imagen_estado } = req.body;

  let imagenDriveId: string | undefined;

  try {
    if (producto_id == null || imagen_principal == null || imagen_orden == null || !imagen_estado) {
      return res.status(400).json(errorResponse('Todos los campos son obligatorios'));
    }

    const productoId = Number(producto_id);
    const orden = Number(imagen_orden);
    const esPrincipal = aBooleano(imagen_principal);

    // Se valida ANTES de subir a Drive, para no subir un archivo que luego se descartaría
    if (await ordenOcupado(productoId, orden)) {
      return res.status(409).json(
        errorResponse(`El producto ya tiene una imagen con la secuencia ${orden}`)
      );
    }

    const imagenDrive = await subirImagenDrive(req.file);
    imagenDriveId = imagenDrive.fileId;

    const nuevaImagen = await ProductoImagen.create({
      producto_id: productoId,
      imagen_drive_id: imagenDrive.fileId,
      imagen_ruta: imagenDrive.url,
      imagen_principal: esPrincipal,
      imagen_orden: orden,
      imagen_estado,
    });

    if (esPrincipal) {
      await desmarcarPrincipales(productoId, nuevaImagen.imagen_id);
    }

    return res.status(201).json(
      successResponse(nuevaImagen, 'Imagen subida a Google Drive y registrada correctamente')
    );
  } catch (error) {
    if (imagenDriveId) {
      try {
        await eliminarImagenDrive(imagenDriveId);
      } catch (errorEliminacion) {
        console.error('No se pudo eliminar la imagen de Google Drive:', errorEliminacion);
      }
    }

    if (error instanceof UniqueConstraintError) {
      return res.status(409).json(errorResponse('Esa secuencia ya está en uso para este producto'));
    }

    const msg = error instanceof Error ? error.message : 'Error al subir la imagen';
    return res.status(500).json(errorResponse(msg));
  }
};

// ---------- Actualizar (con validación de secuencia) ----------
export const actualizarProductoImagene = async (req: Request, res: Response): Promise<Response> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.query;
  const { producto_id, imagen_ruta, imagen_principal, imagen_orden, imagen_estado } = req.body;

  try {
    const imagen = await ProductoImagen.findByPk(id as string);

    if (!imagen) {
      return res.status(404).json(errorResponse('Imagen de producto no encontrada'));
    }

    const productoDestino = producto_id != null ? Number(producto_id) : imagen.producto_id;
    const ordenDestino = imagen_orden != null ? Number(imagen_orden) : imagen.imagen_orden;

    if (
      (producto_id != null || imagen_orden != null) &&
      (await ordenOcupado(productoDestino, ordenDestino, imagen.imagen_id))
    ) {
      return res.status(409).json(
        errorResponse(`El producto ya tiene una imagen con la secuencia ${ordenDestino}`)
      );
    }

    imagen.producto_id = productoDestino;
    imagen.imagen_ruta = imagen_ruta ?? imagen.imagen_ruta;
    imagen.imagen_orden = ordenDestino;
    imagen.imagen_estado = imagen_estado ?? imagen.imagen_estado;
    if (imagen_principal != null) imagen.imagen_principal = aBooleano(imagen_principal);

    await imagen.save();

    if (imagen_principal != null && imagen.imagen_principal) {
      await desmarcarPrincipales(imagen.producto_id, imagen.imagen_id);
    }

    return res.json(successResponse(imagen, 'Imagen de producto actualizada correctamente'));
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      return res.status(409).json(errorResponse('Esa secuencia ya está en uso para este producto'));
    }
    const msg = error instanceof Error ? error.message : 'Error al actualizar la imagen de producto';
    return res.status(500).json(errorResponse(msg));
  }
};

// ---------- Reordenar varias imágenes a la vez ----------
export const reordenarProductoImagenes = async (req: Request, res: Response): Promise<Response> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const productoId = Number(req.body.producto_id);
  const items = (req.body.items as { imagen_id: number; imagen_orden: number }[]).map((i) => ({
    imagen_id: Number(i.imagen_id),
    imagen_orden: Number(i.imagen_orden),
  }));

  try {
    const existentes = await ProductoImagen.findAll({ where: { producto_id: productoId } });
    const idsDelProducto = new Set(existentes.map((i) => i.imagen_id));

    const ajena = items.find((i) => !idsDelProducto.has(i.imagen_id));
    if (ajena) {
      return res.status(400).json(
        errorResponse(`La imagen ${ajena.imagen_id} no pertenece a este producto`)
      );
    }

    // Estado final: lo que ya había + los cambios enviados. No puede quedar ninguna secuencia repetida
    const finales = new Map<number, number>(existentes.map((i) => [i.imagen_id, i.imagen_orden]));
    items.forEach((i) => finales.set(i.imagen_id, i.imagen_orden));

    const usadas = new Set<number>();
    for (const orden of finales.values()) {
      if (usadas.has(orden)) {
        return res.status(409).json(
          errorResponse('Hay secuencias repetidas. Envía todas las imágenes del producto con secuencias distintas')
        );
      }
      usadas.add(orden);
    }

    await ProductoImagen.sequelize!.transaction(async (t) => {
      // Fase 1: valores temporales negativos, para que un intercambio no choque a mitad del proceso
      for (const [idx, item] of items.entries()) {
        await ProductoImagen.update(
          { imagen_orden: -(idx + 1) },
          { where: { imagen_id: item.imagen_id }, transaction: t }
        );
      }
      // Fase 2: valores definitivos
      for (const item of items) {
        await ProductoImagen.update(
          { imagen_orden: item.imagen_orden },
          { where: { imagen_id: item.imagen_id }, transaction: t }
        );
      }
    });

    return res.json(successResponse(null, 'Secuencia de imágenes actualizada'));
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      return res.status(409).json(errorResponse('Esa secuencia ya está en uso para este producto'));
    }
    const msg = error instanceof Error ? error.message : 'Error al reordenar las imágenes';
    return res.status(500).json(errorResponse(msg));
  }
};

export const obtenerProductoImagenes = async (req: Request, res: Response): Promise<Response> => {
  try {
    const productoImagenes = await ProductoImagen.findAll({
      order: [['imagen_id', 'ASC']],
    });

    return res.json(successResponse(productoImagenes, 'Imágenes de productos encontradas'));
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Error al listar las imágenes de productos';
    return res.status(500).json(errorResponse(msg));
  }
};

export const obtenerProductoImagenePorId = async (req: Request, res: Response): Promise<Response> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.query;

  try {
    const productoImagen = await ProductoImagen.findByPk(id as string);

    if (!productoImagen) {
      return res.status(404).json(errorResponse('Imagen de producto no encontrada'));
    }

    return res.json(successResponse(productoImagen, 'Imagen de producto encontrada'));
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Error al obtener la imagen de producto';
    return res.status(500).json(errorResponse(msg));
  }
};

export const crearProductoImagene = async (req: Request, res: Response): Promise<Response> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    producto_id,
    imagen_ruta,
    imagen_principal,
    imagen_orden,
    imagen_estado,
  } = req.body;

  try {
    if (
      producto_id == null ||
      !imagen_ruta ||
      imagen_principal == null ||
      imagen_orden == null ||
      !imagen_estado
    ) {
      return res.status(400).json(
        errorResponse('Los campos producto_id, imagen_ruta, imagen_principal, imagen_orden e imagen_estado son obligatorios')
      );
    }

    const nuevaImagen = await ProductoImagen.create({
      producto_id,
      imagen_ruta,
      imagen_principal,
      imagen_orden,
      imagen_estado,
    });

    return res.status(201).json(
      successResponse(nuevaImagen, 'Imagen de producto creada correctamente')
    );
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Error al crear la imagen de producto';
    return res.status(500).json(errorResponse(msg));
  }
};

export const eliminarProductoImagene = async (req: Request, res: Response): Promise<Response> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const id = Number(req.query.id);

  try {
    const productoImagen = await ProductoImagen.findByPk(id);

    if (!productoImagen) {
      return res.status(404).json(
        errorResponse('Imagen de producto no encontrada')
      );
    }

    const fileId = productoImagen.imagen_drive_id;

    await productoImagen.destroy();
    try {

      await eliminarImagenDrive(fileId);

    } catch (errorDrive) {

      console.error(
        'No se pudo eliminar la imagen de Google Drive:',
        errorDrive
      );

    }

    return res.json(
      successResponse(
        null,
        'Imagen de producto eliminada correctamente'
      )
    );

  } catch (error) {

    const msg = error instanceof Error
      ? error.message
      : 'Error al eliminar la imagen de producto';
    return res.status(500).json(errorResponse(msg));
  }
};

export const verImagenProducto = async (req: Request, res: Response): Promise<void> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).send('ID inválido');
    return;
  }

  const id = Number(req.query.id);

  try {
    const imagen = await ProductoImagen.findByPk(id);

    if (!imagen?.imagen_drive_id) {
      res.status(404).send('Imagen no encontrada');
      return;
    }

    if (!oauth2Client.credentials.refresh_token) await cargarTokens();

    const drive = google.drive({ version: 'v3', auth: oauth2Client });

    const archivo = await drive.files.get(
      { fileId: imagen.imagen_drive_id, alt: 'media' },
      { responseType: 'stream' }
    );

    res.setHeader('Content-Type', String(archivo.headers['content-type'] ?? 'image/jpeg'));
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'); // por si usas helmet

    archivo.data.on('error', (err: Error) => {
      console.error('Error en el stream de Drive:', err);
      if (!res.headersSent) res.status(500).end();
      else res.end();
    });

    archivo.data.pipe(res);
  } catch (error) {
    console.error('Error al leer imagen de Drive:', error);
    if (!res.headersSent) res.status(500).send('No se pudo obtener la imagen');
  }
};

export const obtenerImagenesPublicas = async (_req: Request, res: Response): Promise<Response> => {
  try {
    const imagenes = await ProductoImagen.findAll({
      where: { imagen_estado: 'ACT' },
      attributes: ['imagen_id', 'producto_id', 'imagen_principal', 'imagen_orden', 'imagen_estado'],
      order: [['imagen_orden', 'ASC']],
    });

    return res.json(successResponse(imagenes, 'Imágenes del catálogo'));
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Error al listar las imágenes';
    return res.status(500).json(errorResponse(msg));
  }
};