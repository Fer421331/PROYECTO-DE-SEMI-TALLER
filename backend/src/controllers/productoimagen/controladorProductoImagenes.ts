import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import ProductoImagen from '../../models/modeloProductoImagen.js';
import { errorResponse, successResponse } from '../../utils/sendResponses.js';
import {
  subirImagenDrive,
  eliminarImagenDrive,
  obtenerStreamImagenDrive,
} from '../../services/googleDrive.service.js';

export const obtenerProductoImagenes = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const productoImagenes = await ProductoImagen.findAll({
      order: [['imagen_id', 'ASC']],
    });

    return res.json(
      successResponse(productoImagenes, 'Imágenes de productos encontradas'),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al listar las imágenes de productos';
    return res.status(500).json(errorResponse(msg));
  }
};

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
    const productoImagen = await ProductoImagen.findByPk(id as string);

    if (!productoImagen) {
      return res
        .status(404)
        .json(errorResponse('Imagen de producto no encontrada'));
    }

    return res.json(
      successResponse(productoImagen, 'Imagen de producto encontrada'),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al obtener la imagen de producto';
    return res.status(500).json(errorResponse(msg));
  }
};

// Sirve el archivo de Drive a través de la API (ruta pública).
// Solo entrega archivos que estén registrados y activos en la base de datos.
export const verImagen = async (
  req: Request,
  res: Response,
): Promise<Response | void> => {
  try {
    const fileId = String(req.params.fileId);

    const registro = await ProductoImagen.findOne({
      where: { imagen_drive_id: fileId, imagen_estado: 'ACT' },
    });

    if (!registro) {
      return res.status(404).end();
    }

    const { stream, mimeType } = await obtenerStreamImagenDrive(fileId);

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    // Permite mostrar la imagen desde el frontend (otro origen/puerto)
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    stream.on('error', (err) => {
      console.error('Error leyendo la imagen de Google Drive:', err);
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

// Crear registro manual (la imagen ya existe en Drive)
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
      return res
        .status(400)
        .json(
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

    return res
      .status(201)
      .json(successResponse(nuevaImagen, 'Imagen de producto creada correctamente'));
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al crear la imagen de producto';
    return res.status(500).json(errorResponse(msg));
  }
};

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
    const productoImagen = await ProductoImagen.findByPk(id as string);

    if (!productoImagen) {
      return res
        .status(404)
        .json(errorResponse('Imagen de producto no encontrada'));
    }

    productoImagen.producto_id = producto_id ?? productoImagen.producto_id;
    productoImagen.imagen_ruta = imagen_ruta ?? productoImagen.imagen_ruta;
    productoImagen.imagen_principal =
      imagen_principal ?? productoImagen.imagen_principal;
    productoImagen.imagen_orden = imagen_orden ?? productoImagen.imagen_orden;
    productoImagen.imagen_estado = imagen_estado ?? productoImagen.imagen_estado;

    await productoImagen.save();

    return res.json(
      successResponse(productoImagen, 'Imagen de producto actualizada correctamente'),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al actualizar la imagen de producto';
    return res.status(500).json(errorResponse(msg));
  }
};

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
      await eliminarImagenDrive(fileId);
    } catch (errorDrive) {
      console.error('No se pudo eliminar la imagen de Google Drive:', errorDrive);
    }

    return res.json(
      successResponse(null, 'Imagen de producto eliminada correctamente'),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al eliminar la imagen de producto';
    return res.status(500).json(errorResponse(msg));
  }
};

export const subirCrearProductoImagen = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  if (!req.file) {
    return res.status(400).json(errorResponse('Debes seleccionar una imagen'));
  }

  const { producto_id, imagen_principal, imagen_orden, imagen_estado } =
    req.body;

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

    const imagenDrive = await subirImagenDrive(req.file);

    imagenDriveId = imagenDrive.fileId;

    const nuevaImagen = await ProductoImagen.create({
      producto_id: Number(producto_id),
      imagen_drive_id: imagenDrive.fileId,
      // Ruta relativa a esta API: <baseUrl del router>/file/<id de Drive>
      imagen_ruta: `${req.baseUrl}/file/${imagenDrive.fileId}`,
      imagen_principal:
        imagen_principal === true || imagen_principal === 'true',
      imagen_orden: Number(imagen_orden),
      imagen_estado,
    });

    return res
      .status(201)
      .json(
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

    const msg = error instanceof Error ? error.message : 'Error al subir la imagen';

    return res.status(500).json(errorResponse(msg));
  }
};