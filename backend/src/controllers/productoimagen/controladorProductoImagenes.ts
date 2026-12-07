
import { Request, Response } from 'express';
import { validationResult } from 'express-validator';

import ProductoImagen from '../../models/modeloProductoImagen.js';
import Producto from '../../models/modeloProducto.js';

import { errorResponse, successResponse } from '../../utils/sendResponses.js';

import {
  subirImagenDrive,
  eliminarImagenDrive,
  obtenerStreamImagenDrive,
  listarImagenesCarpetaDrive,
} from '../../services/googleDrive.service.js';

// ============================================================
// NORMALIZAR NOMBRES
// ============================================================

const normalizarNombre = (nombre: string): string => {
  return nombre
    .replace(/\.[^.]+$/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
};

// ============================================================
// OBTENER TODAS LAS IMÁGENES DE PRODUCTOS
// ============================================================

export const obtenerProductoImagenes = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const productoImagenes = await ProductoImagen.findAll({
      order: [['imagen_id', 'ASC']],
    });

    return res.json(
      successResponse(
        productoImagenes,
        'Imágenes de productos encontradas',
      ),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al listar las imágenes de productos';

    return res.status(500).json(errorResponse(msg));
  }
};

// ============================================================
// OBTENER UNA IMAGEN POR ID
// ============================================================

export const obtenerProductoImagenePorId = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.query;

  try {
    const productoImagen = await ProductoImagen.findByPk(
      id as string,
    );

    if (!productoImagen) {
      return res
        .status(404)
        .json(errorResponse('Imagen de producto no encontrada'));
    }

    return res.json(
      successResponse(
        productoImagen,
        'Imagen de producto encontrada',
      ),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al obtener la imagen de producto';

    return res.status(500).json(errorResponse(msg));
  }
};

// ============================================================
// MOSTRAR IMAGEN DESDE GOOGLE DRIVE
// ============================================================

export const verImagen = async (
  req: Request,
  res: Response,
): Promise<Response | void> => {
  try {
    const fileId = String(req.params.fileId);

    const registro = await ProductoImagen.findOne({
      where: {
        imagen_drive_id: fileId,
        imagen_estado: 'ACT',
      },
    });

    if (!registro) {
      return res.status(404).end();
    }

    const { stream, mimeType } =
      await obtenerStreamImagenDrive(fileId);

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader(
      'Cross-Origin-Resource-Policy',
      'cross-origin',
    );

    stream.on('error', (err) => {
      console.error(
        'Error leyendo la imagen de Google Drive:',
        err,
      );

      if (!res.headersSent) {
        res.status(502).end();
      } else {
        res.destroy();
      }
    });

    stream.pipe(res);
  } catch (error) {
    console.error('Error al servir la imagen:', error);

    if (!res.headersSent) {
      return res.status(502).end();
    }
  }
};

// ============================================================
// CREAR REGISTRO MANUAL DE IMAGEN
// ============================================================

export const crearProductoImagene = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    producto_id,
    imagen_ruta,
    imagen_drive_id,
    imagen_principal,
    imagen_orden,
    imagen_estado,
  } = req.body;

  try {
    if (
      producto_id == null ||
      !imagen_ruta ||
      !imagen_drive_id ||
      imagen_principal == null ||
      imagen_orden == null ||
      !imagen_estado
    ) {
      return res.status(400).json(
        errorResponse(
          'Los campos producto_id, imagen_ruta, imagen_drive_id, imagen_principal, imagen_orden e imagen_estado son obligatorios',
        ),
      );
    }

    const nuevaImagen = await ProductoImagen.create({
      producto_id,
      imagen_ruta,
      imagen_drive_id,
      imagen_principal,
      imagen_orden,
      imagen_estado,
    });

    return res.status(201).json(
      successResponse(
        nuevaImagen,
        'Imagen de producto creada correctamente',
      ),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al crear la imagen de producto';

    return res.status(500).json(errorResponse(msg));
  }
};

// ============================================================
// ACTUALIZAR REGISTRO DE IMAGEN
// ============================================================

export const actualizarProductoImagene = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.query;

  const {
    producto_id,
    imagen_ruta,
    imagen_principal,
    imagen_orden,
    imagen_estado,
  } = req.body;

  try {
    const productoImagen = await ProductoImagen.findByPk(
      id as string,
    );

    if (!productoImagen) {
      return res
        .status(404)
        .json(errorResponse('Imagen de producto no encontrada'));
    }

    productoImagen.producto_id =
      producto_id ?? productoImagen.producto_id;

    productoImagen.imagen_ruta =
      imagen_ruta ?? productoImagen.imagen_ruta;

    productoImagen.imagen_principal =
      imagen_principal ?? productoImagen.imagen_principal;

    productoImagen.imagen_orden =
      imagen_orden ?? productoImagen.imagen_orden;

    productoImagen.imagen_estado =
      imagen_estado ?? productoImagen.imagen_estado;

    await productoImagen.save();

    return res.json(
      successResponse(
        productoImagen,
        'Imagen de producto actualizada correctamente',
      ),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al actualizar la imagen de producto';

    return res.status(500).json(errorResponse(msg));
  }
};

// ============================================================
// ELIMINAR IMAGEN
// ============================================================

export const eliminarProductoImagene = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const id = Number(req.query.id);

  try {
    const productoImagen = await ProductoImagen.findByPk(id);

    if (!productoImagen) {
      return res
        .status(404)
        .json(errorResponse('Imagen de producto no encontrada'));
    }

    const fileId = productoImagen.imagen_drive_id;

    await productoImagen.destroy();

    try {
      // No eliminar de Drive si el mismo archivo
      // continúa asociado a otro registro.
      const otraReferencia = await ProductoImagen.findOne({
        where: {
          imagen_drive_id: fileId,
        },
      });

      if (!otraReferencia) {
        await eliminarImagenDrive(fileId);
      }
    } catch (errorDrive) {
      console.error(
        'No se pudo eliminar la imagen de Google Drive:',
        errorDrive,
      );
    }

    return res.json(
      successResponse(
        null,
        'Imagen de producto eliminada correctamente',
      ),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al eliminar la imagen de producto';

    return res.status(500).json(errorResponse(msg));
  }
};

// ============================================================
// SUBIR IMAGEN A GOOGLE DRIVE Y REGISTRARLA EN MYSQL
// ============================================================

export const subirCrearProductoImagen = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  if (!req.file) {
    return res
      .status(400)
      .json(errorResponse('Debes seleccionar una imagen'));
  }

  const {
    producto_id,
    imagen_principal,
    imagen_orden,
    imagen_estado,
  } = req.body;

  let imagenDriveId: string | undefined;

  try {
    if (
      producto_id == null ||
      imagen_principal == null ||
      imagen_orden == null ||
      !imagen_estado
    ) {
      return res
        .status(400)
        .json(errorResponse('Todos los campos son obligatorios'));
    }

    const producto = await Producto.findByPk(
      Number(producto_id),
    );

    if (!producto) {
      return res.status(404).json(
        errorResponse('El producto no existe'),
      );
    }

    const imagenDrive = await subirImagenDrive(req.file);

    imagenDriveId = imagenDrive.fileId;

    const esPrincipal =
      imagen_principal === true ||
      imagen_principal === 'true';

    if (esPrincipal) {
      await ProductoImagen.update(
        { imagen_principal: false },
        {
          where: {
            producto_id: Number(producto_id),
            imagen_principal: true,
            imagen_estado: 'ACT',
          },
        },
      );
    }

    const nuevaImagen = await ProductoImagen.create({
      producto_id: Number(producto_id),

      imagen_drive_id: imagenDrive.fileId,

      imagen_ruta: `${req.baseUrl}/file/${imagenDrive.fileId}`,

      imagen_principal: esPrincipal,

      imagen_orden: Number(imagen_orden),

      imagen_estado,
    });

    return res.status(201).json(
      successResponse(
        nuevaImagen,
        'Imagen subida a Google Drive y registrada correctamente',
      ),
    );
  } catch (error) {
    if (imagenDriveId) {
      try {
        await eliminarImagenDrive(imagenDriveId);
      } catch (errorEliminacion) {
        console.error(
          'No se pudo eliminar la imagen de Google Drive:',
          errorEliminacion,
        );
      }
    }

    const msg =
      error instanceof Error
        ? error.message
        : 'Error al subir la imagen';

    return res.status(500).json(errorResponse(msg));
  }
};

// ============================================================
// LISTAR IMÁGENES DISPONIBLES EN GOOGLE DRIVE
// INDICAR SI YA ESTÁN ASIGNADAS A UN PRODUCTO
// ============================================================

export const listarImagenesDrive = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const archivosDrive = await listarImagenesCarpetaDrive();

    const imagenesRegistradas = await ProductoImagen.findAll({
      attributes: ['imagen_drive_id'],
    });

    const imagenesEnUso = new Set(
      imagenesRegistradas.map(
        (imagen) => imagen.imagen_drive_id,
      ),
    );

    const imagenes = archivosDrive.map((archivo) => ({
      imagen_drive_id: archivo.fileId,
      imagen_nombre: archivo.nombre,
      imagen_ruta: `${req.baseUrl}/file/${archivo.fileId}`,
      en_uso: imagenesEnUso.has(archivo.fileId),
    }));

    return res.json(
      successResponse(
        imagenes,
        'Imágenes disponibles de Google Drive encontradas',
      ),
    );
  } catch (error) {
    console.error('Error al listar imágenes de Drive:', error);

    const msg =
      error instanceof Error
        ? error.message
        : 'Error al listar imágenes de Google Drive';

    return res.status(500).json(errorResponse(msg));
  }
};

// ============================================================
// ASOCIAR IMAGEN EXISTENTE DE GOOGLE DRIVE A UN PRODUCTO
// ============================================================

export const asociarImagenDrive = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const {
    producto_id,
    imagen_drive_id,
    imagen_principal,
    imagen_orden,
    imagen_estado,
  } = req.body;

  try {
    if (
      !producto_id ||
      !imagen_drive_id ||
      imagen_principal == null ||
      imagen_orden == null ||
      !imagen_estado
    ) {
      return res.status(400).json(
        errorResponse(
          'Los campos producto_id, imagen_drive_id, imagen_principal, imagen_orden e imagen_estado son obligatorios',
        ),
      );
    }

    // Verificar producto.
    const producto = await Producto.findByPk(
      Number(producto_id),
    );

    if (!producto) {
      return res.status(404).json(
        errorResponse('El producto no existe'),
      );
    }

    // Verificar que la imagen exista en Drive.
    const archivosDrive = await listarImagenesCarpetaDrive();

    const archivoDrive = archivosDrive.find(
      (archivo) => archivo.fileId === imagen_drive_id,
    );

    if (!archivoDrive) {
      return res.status(404).json(
        errorResponse(
          'La imagen seleccionada no existe en Google Drive',
        ),
      );
    }

    // Evitar duplicados.
    const imagenExistente = await ProductoImagen.findOne({
      where: {
        imagen_drive_id,
      },
    });

    if (imagenExistente) {
      return res.status(409).json(
        errorResponse(
          'Esta imagen ya está asociada a un producto',
        ),
      );
    }

    const esPrincipal =
      imagen_principal === true ||
      imagen_principal === 'true';

    // Si será principal, desmarcar la anterior.
    if (esPrincipal) {
      await ProductoImagen.update(
        {
          imagen_principal: false,
        },
        {
          where: {
            producto_id: Number(producto_id),
            imagen_principal: true,
            imagen_estado: 'ACT',
          },
        },
      );
    }

    // Registrar asociación.
    const nuevaImagen = await ProductoImagen.create({
      producto_id: Number(producto_id),

      imagen_drive_id,

      imagen_ruta: `${req.baseUrl}/file/${imagen_drive_id}`,

      imagen_principal: esPrincipal,

      imagen_orden: Number(imagen_orden),

      imagen_estado,
    });

    return res.status(201).json(
      successResponse(
        nuevaImagen,
        'Imagen de Google Drive asociada al producto correctamente',
      ),
    );
  } catch (error) {
    console.error('Error al asociar imagen de Drive:', error);

    const msg =
      error instanceof Error
        ? error.message
        : 'Error al asociar imagen de Google Drive';

    return res.status(500).json(errorResponse(msg));
  }
};

// ============================================================
// SINCRONIZAR IMÁGENES EXISTENTES DE GOOGLE DRIVE CON MYSQL
// ============================================================

export const sincronizarImagenesDrive = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    // 1. Consultar productos activos.
    const productos = await Producto.findAll({
      attributes: [
        'producto_id',
        'producto_nombre',
      ],
      where: {
        producto_activo: 'ACT',
      },
    });

    // 2. Crear índice de productos por nombre normalizado.
    const productosPorNombre = new Map<
      string,
      Array<{
        producto_id: number;
        producto_nombre: string;
      }>
    >();

    for (const producto of productos) {
      const nombre = normalizarNombre(
        producto.producto_nombre,
      );

      const existentes =
        productosPorNombre.get(nombre) ?? [];

      existentes.push({
        producto_id: producto.producto_id,
        producto_nombre: producto.producto_nombre,
      });

      productosPorNombre.set(nombre, existentes);
    }

    // 3. Consultar imágenes existentes en Google Drive.
    const archivosDrive =
      await listarImagenesCarpetaDrive();

    let registradas = 0;
    let duplicadas = 0;
    let erroresRegistro = 0;

    const sinRelacionar: string[] = [];
    const nombresAmbiguos: string[] = [];
    const errores: string[] = [];

    // 4. Recorrer imágenes de Google Drive.
    for (const archivo of archivosDrive) {
      try {
        const nombreImagen = normalizarNombre(
          archivo.nombre,
        );

        const coincidencias =
          productosPorNombre.get(nombreImagen);

        if (!coincidencias || coincidencias.length === 0) {
          sinRelacionar.push(archivo.nombre);
          continue;
        }

        if (coincidencias.length > 1) {
          nombresAmbiguos.push(archivo.nombre);
          continue;
        }

        const producto = coincidencias[0];

        // 5. Verificar si ya está registrada.
        const imagenExistente =
          await ProductoImagen.findOne({
            where: {
              imagen_drive_id: archivo.fileId,
            },
          });

        if (imagenExistente) {
          duplicadas++;
          continue;
        }

        // 6. Determinar el orden.
        const ultimaImagen =
          await ProductoImagen.findOne({
            where: {
              producto_id: producto.producto_id,
            },
            order: [['imagen_orden', 'DESC']],
          });

        const orden = ultimaImagen
          ? Number(ultimaImagen.imagen_orden) + 1
          : 0;

        // 7. Verificar imagen principal existente.
        const imagenPrincipalExistente =
          await ProductoImagen.findOne({
            where: {
              producto_id: producto.producto_id,
              imagen_principal: true,
              imagen_estado: 'ACT',
            },
          });

        // 8. Registrar imagen.
        await ProductoImagen.create({
          producto_id: producto.producto_id,

          imagen_drive_id: archivo.fileId,

          imagen_ruta:
            `${req.baseUrl}/file/${archivo.fileId}`,

          imagen_principal:
            !imagenPrincipalExistente,

          imagen_orden: orden,

          imagen_estado: 'ACT',
        });

        registradas++;
      } catch (errorArchivo) {
        erroresRegistro++;

        const mensaje =
          errorArchivo instanceof Error
            ? errorArchivo.message
            : 'Error desconocido';

        errores.push(
          `${archivo.nombre}: ${mensaje}`,
        );

        console.error(
          `Error registrando ${archivo.nombre}:`,
          errorArchivo,
        );
      }
    }

    // 9. Devolver resultados.
    return res.json(
      successResponse(
        {
          total_productos: productos.length,

          total_archivos_drive: archivosDrive.length,

          imagenes_registradas: registradas,

          imagenes_duplicadas: duplicadas,

          imagenes_sin_producto: sinRelacionar,

          imagenes_con_nombre_ambiguo: nombresAmbiguos,

          errores_registro: erroresRegistro,

          errores,
        },
        'Sincronización de imágenes de Google Drive finalizada',
      ),
    );
  } catch (error) {
    console.error(
      'Error al sincronizar imágenes de Google Drive:',
      error,
    );

    const msg =
      error instanceof Error
        ? error.message
        : 'Error al sincronizar imágenes de Google Drive';

    return res.status(500).json(errorResponse(msg));
  }
};
