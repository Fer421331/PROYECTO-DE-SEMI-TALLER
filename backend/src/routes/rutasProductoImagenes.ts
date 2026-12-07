
import { Router } from 'express';
import { body, param, query } from 'express-validator';

import { verificarToken } from '../config/auth.middleware.js';
import { subirArchivo } from '../config/multer.middleware.js';

import {
  subirCrearProductoImagen,
  obtenerProductoImagenes,
  obtenerProductoImagenePorId,
  crearProductoImagene,
  actualizarProductoImagene,
  eliminarProductoImagene,
  verImagen,
  sincronizarImagenesDrive,
  listarImagenesDrive,
  asociarImagenDrive,
} from '../controllers/productoimagen/controladorProductoImagenes.js';

const router: Router = Router();

// ============================================================
// RUTAS PÚBLICAS
// No requieren autenticación.
// ============================================================

// Mostrar imagen desde Google Drive.
router.get(
  '/file/:fileId',
  [
    param('fileId')
      .trim()
      .notEmpty()
      .withMessage('El ID del archivo es obligatorio')
      .isLength({ max: 100 })
      .withMessage('El ID del archivo no es válido'),
  ],
  verImagen,
);

// Obtener todas las imágenes.
router.get(
  '/all',
  obtenerProductoImagenes,
);

// Obtener una imagen por ID.
router.get(
  '/one',
  [
    query('id')
      .notEmpty()
      .withMessage('El ID es obligatorio')
      .bail()
      .isInt({ min: 1 })
      .withMessage('El ID debe ser positivo'),
  ],
  obtenerProductoImagenePorId,
);

// ============================================================
// RUTAS PROTEGIDAS
// Todas las rutas siguientes requieren JWT.
// ============================================================

router.use(verificarToken);

// ============================================================
// LISTAR IMÁGENES DISPONIBLES EN GOOGLE DRIVE
// GET /api/producto-imagenes/drive
// ============================================================

router.get(
  '/drive',
  listarImagenesDrive,
);

// ============================================================
// SINCRONIZAR IMÁGENES DE GOOGLE DRIVE
// POST /api/producto-imagenes/sync-drive
// ============================================================

router.post(
  '/sync-drive',
  sincronizarImagenesDrive,
);

// ============================================================
// CREAR REGISTRO MANUAL DE IMAGEN
// POST /api/producto-imagenes/create
// ============================================================

router.post(
  '/create',
  [
    body('producto_id')
      .notEmpty()
      .withMessage('El producto es obligatorio')
      .bail()
      .isInt({ min: 1 })
      .withMessage('El producto debe ser un entero positivo'),

    body('imagen_ruta')
      .trim()
      .notEmpty()
      .withMessage('La ruta de imagen es obligatoria'),

    body('imagen_drive_id')
      .trim()
      .notEmpty()
      .withMessage('El ID de Drive es obligatorio'),

    body('imagen_principal')
      .notEmpty()
      .withMessage('El campo principal es obligatorio')
      .bail()
      .isBoolean()
      .withMessage('Debe ser true o false'),

    body('imagen_orden')
      .notEmpty()
      .withMessage('El orden es obligatorio')
      .bail()
      .isInt({ min: 0, max: 32767 })
      .withMessage('El orden debe estar entre 0 y 32767'),

    body('imagen_estado')
      .notEmpty()
      .withMessage('El estado es obligatorio')
      .bail()
      .isIn(['ACT', 'INA'])
      .withMessage('El estado debe ser ACT o INA'),
  ],
  crearProductoImagene,
);

// ============================================================
// ASOCIAR IMAGEN EXISTENTE DE GOOGLE DRIVE
// POST /api/producto-imagenes/asociar
// ============================================================

router.post(
  '/asociar',
  [
    body('producto_id')
      .notEmpty()
      .withMessage('El producto es obligatorio')
      .bail()
      .isInt({ min: 1 })
      .withMessage('El producto debe ser un entero positivo'),

    body('imagen_drive_id')
      .trim()
      .notEmpty()
      .withMessage('El ID de Drive es obligatorio'),

    body('imagen_principal')
      .notEmpty()
      .withMessage('El campo principal es obligatorio')
      .bail()
      .isBoolean()
      .withMessage('Debe ser true o false'),

    body('imagen_orden')
      .notEmpty()
      .withMessage('El orden es obligatorio')
      .bail()
      .isInt({ min: 0, max: 32767 })
      .withMessage('El orden debe estar entre 0 y 32767'),

    body('imagen_estado')
      .notEmpty()
      .withMessage('El estado es obligatorio')
      .bail()
      .isIn(['ACT', 'INA'])
      .withMessage('El estado debe ser ACT o INA'),
  ],
  asociarImagenDrive,
);

// ============================================================
// SUBIR IMAGEN A GOOGLE DRIVE
// POST /api/producto-imagenes/upload
// ============================================================

router.post(
  '/upload',
  subirArchivo.single('imagen'),
  [
    body('producto_id')
      .notEmpty()
      .withMessage('El producto es obligatorio')
      .bail()
      .isInt({ min: 1 })
      .withMessage('El producto debe ser un entero positivo'),

    body('imagen_principal')
      .notEmpty()
      .withMessage('El campo principal es obligatorio')
      .bail()
      .isBoolean()
      .withMessage('Debe ser true o false'),

    body('imagen_orden')
      .notEmpty()
      .withMessage('El orden es obligatorio')
      .bail()
      .isInt({ min: 0, max: 32767 })
      .withMessage('El orden debe estar entre 0 y 32767'),

    body('imagen_estado')
      .notEmpty()
      .withMessage('El estado es obligatorio')
      .bail()
      .isIn(['ACT', 'INA'])
      .withMessage('El estado debe ser ACT o INA'),
  ],
  subirCrearProductoImagen,
);

// ============================================================
// ACTUALIZAR IMAGEN
// PUT /api/producto-imagenes/update?id=1
// ============================================================

router.put(
  '/update',
  [
    query('id')
      .notEmpty()
      .withMessage('El ID es obligatorio')
      .bail()
      .isInt({ min: 1 })
      .withMessage('El ID debe ser positivo'),

    body('producto_id')
      .optional()
      .isInt({ min: 1 })
      .withMessage('El producto debe ser un entero positivo'),

    body('imagen_principal')
      .optional()
      .isBoolean()
      .withMessage('Debe ser true o false'),

    body('imagen_orden')
      .optional()
      .isInt({ min: 0, max: 32767 })
      .withMessage('El orden debe estar entre 0 y 32767'),

    body('imagen_estado')
      .optional()
      .isIn(['ACT', 'INA'])
      .withMessage('El estado debe ser ACT o INA'),
  ],
  actualizarProductoImagene,
);

// ============================================================
// ELIMINAR IMAGEN
// DELETE /api/producto-imagenes/delete?id=1
// ============================================================

router.delete(
  '/delete',
  [
    query('id')
      .notEmpty()
      .withMessage('El ID es obligatorio')
      .bail()
      .isInt({ min: 1 })
      .withMessage('El ID debe ser positivo'),
  ],
  eliminarProductoImagene,
);

export default router;
