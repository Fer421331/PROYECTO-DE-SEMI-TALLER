import { Router } from 'express';
import { body, query } from 'express-validator';

import { verificarToken } from '../config/auth.middleware.js';
import { subirArchivo } from '../config/multer.middleware.js';

import {
  subirCrearProductoImagen,
  obtenerProductoImagenes,
  obtenerProductoImagenePorId,
  actualizarProductoImagene,
  eliminarProductoImagene,
  verImagenProducto,
  obtenerImagenesPublicas,
  obtenerImagenesPorProducto,
  reordenarProductoImagenes,
} from '../controllers/productoimagen/controladorProductoImagenes.js';

const router: Router = Router();
router.get(
  '/file',
  [
    query('id')
      .notEmpty()
      .withMessage('El ID es obligatorio')
      .bail()
      .isInt({ min: 1 })
      .withMessage('El ID debe ser positivo'),
  ],
  verImagenProducto
);

router.get('/public', obtenerImagenesPublicas);
router.use(verificarToken);

// Subida de imagen
router.post(
  '/upload',
  subirArchivo.single('imagen'),
  [
    body('producto_id')
      .notEmpty().withMessage('El producto es obligatorio')
      .bail()
      .isInt({ min: 1 }).withMessage('El producto debe ser un entero positivo'),

    body('imagen_principal')
      .notEmpty().withMessage('El campo principal es obligatorio')
      .bail()
      .isBoolean().withMessage('Debe ser true o false'),

    body('imagen_orden')
      .notEmpty().withMessage('El orden es obligatorio')
      .bail()
      .isInt({ min: 0, max: 32767 }).withMessage('El orden debe estar entre 0 y 32767'),

    body('imagen_estado')
      .notEmpty().withMessage('El estado es obligatorio')
      .bail()
      .isIn(['ACT', 'INA']).withMessage('El estado debe ser ACT o INA'),
  ],
  subirCrearProductoImagen
);

router.get('/all', obtenerProductoImagenes);

router.get(
  '/one',
  [
    query('id')
      .notEmpty().withMessage('El ID es obligatorio')
      .bail()
      .isInt({ min: 1 }).withMessage('El ID debe ser positivo'),
  ],
  obtenerProductoImagenePorId
);

router.put(
  '/update',
  [
    query('id')
      .notEmpty().withMessage('El ID es obligatorio')
      .bail()
      .isInt({ min: 1 }).withMessage('El ID debe ser positivo'),
    body('producto_id').optional().isInt({ min: 1 }).withMessage('El producto debe ser un entero positivo'),
    body('imagen_principal').optional().isBoolean().withMessage('Debe ser true o false'),
    body('imagen_orden').optional().isInt({ min: 0, max: 32767 }).withMessage('El orden debe estar entre 0 y 32767'),
    body('imagen_estado').optional().isIn(['ACT', 'INA']).withMessage('El estado debe ser ACT o INA'),
  ],
  actualizarProductoImagene
);

router.delete(
  '/delete',
  [
    query('id')
      .notEmpty().withMessage('El ID es obligatorio')
      .bail()
      .isInt({ min: 1 }).withMessage('El ID debe ser positivo'),
  ],
  eliminarProductoImagene
);

router.get(
  '/by-product',
  [
    query('producto_id')
      .notEmpty().withMessage('El producto es obligatorio')
      .bail()
      .isInt({ min: 1 }).withMessage('El producto debe ser un entero positivo'),
  ],
  obtenerImagenesPorProducto
);

router.put(
  '/reorder',
  [
    body('producto_id').isInt({ min: 1 }).withMessage('El producto debe ser un entero positivo'),
    body('items').isArray({ min: 1 }).withMessage('Debes enviar al menos una imagen'),
    body('items.*.imagen_id').isInt({ min: 1 }).withMessage('imagen_id inválido'),
    body('items.*.imagen_orden')
      .isInt({ min: 0, max: 32767 })
      .withMessage('El orden debe estar entre 0 y 32767'),
  ],
  reordenarProductoImagenes
);

export default router;