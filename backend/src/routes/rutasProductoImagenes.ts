import { Router } from 'express';
import { body, param, query } from 'express-validator';

import { verificarToken } from '../config/auth.middleware.js';
import { subirArchivo } from '../config/multer.middleware.js';

import {
  subirCrearProductoImagen,
  obtenerProductoImagenes,
  obtenerProductoImagenePorId,
  eliminarProductoImagene,
  verImagen,
  sincronizarImagenesDrive,
} from '../controllers/productoimagen/controladorProductoImagenes.js';

const router: Router = Router();

// ============================================================
// RUTAS PÚBLICAS
// Estas rutas no requieren autenticación porque el navegador
// utiliza <img src=""> para mostrar las imágenes.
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
// SINCRONIZAR IMÁGENES DE GOOGLE DRIVE
// POST /api/producto-imagenes/sync-drive
// ============================================================

router.post(
  '/sync-drive',
  sincronizarImagenesDrive,
);

// ============================================================
// SUBIR IMAGEN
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
// ELIMINAR IMAGEN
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