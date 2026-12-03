import { Router } from "express";
import { body } from "express-validator";
import {
  solicitarCambioPassword,
  confirmarCambioPassword,
  actualizarCambioPassword,
} from "../controllers/usuarios/controladorCambioPassword.js";
import { verificarToken } from "../config/auth.middleware.js";
import { cambiarPasswordPerfil } from "../controllers/usuarios/controladorCambioPassword.js";

const router: Router = Router();

// PASO 1: Solicitar código
router.post(
  "/solicitar",
  [
    body("useremail")
      .trim()
      .notEmpty()
      .withMessage("El correo es obligatorio")
      .bail()
      .isEmail()
      .withMessage("El correo no tiene un formato válido"),
  ],
  solicitarCambioPassword,
);

// PASO 2: Verificar código
router.post(
  "/confirmar",
  [
    body("useremail")
      .trim()
      .notEmpty()
      .isEmail()
      .withMessage("El correo no tiene un formato válido"),

    body("codigo")
      .trim()
      .matches(/^\d{6}$/)
      .withMessage("El código debe ser de 6 dígitos"),
  ],
  confirmarCambioPassword,
);

// PASO 3: Actualizar contraseña
router.post(
  "/actualizar",
  [
    body("useremail")
      .trim()
      .notEmpty()
      .isEmail(),

    body("token")
      .notEmpty()
      .withMessage("La autorización de recuperación es obligatoria"),

    body("password")
      .isString()
      .isLength({ min: 8, max: 72 })
      .withMessage("La contraseña debe tener entre 8 y 72 caracteres")
      .bail()
      .matches(/[A-Za-z]/)
      .withMessage("Debe incluir al menos una letra")
      .bail()
      .matches(/\d/)
      .withMessage("Debe incluir al menos un número"),
  ],
  actualizarCambioPassword,
);

// CAMBIAR CONTRASEÑA DESDE EL PERFIL
router.post(
  "/perfil",
  verificarToken,
  [
    body("passwordActual")
      .notEmpty()
      .withMessage("La contraseña actual es obligatoria"),

    body("passwordNueva")
      .isString()
      .isLength({ min: 8, max: 72 })
      .withMessage("La nueva contraseña debe tener entre 8 y 72 caracteres")
      .bail()
      .matches(/[A-Za-z]/)
      .withMessage("Debe incluir al menos una letra")
      .bail()
      .matches(/\d/)
      .withMessage("Debe incluir al menos un número"),

    body("passwordConfirmar")
      .notEmpty()
      .withMessage("Debes confirmar la nueva contraseña"),
  ],
  cambiarPasswordPerfil,
);
export default router;