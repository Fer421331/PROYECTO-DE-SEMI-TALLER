import argon2 from "argon2";
import { randomInt, randomBytes, createHash } from "node:crypto";
import type { Request, Response } from "express";
import { validationResult } from "express-validator";
import { Op } from "sequelize";

import { DB_LACTAXUME } from "../../config/db.js";
import Usuario from "../../models/Usuario.model.js";
import CambioPassword from "../../models/CambioPassword.model.js";
import TokenRecuperacion from "../../models/modeloTokenRecuperacion.js";
import { enviarCodigoCambioPassword } from "../../services/correo.service.js";

const MINUTOS_EXPIRACION = 10;
const MAX_INTENTOS = 5;
const SEGUNDOS_ENTRE_SOLICITUDES = 60;

const responderError = (res: Response, status: number, mensaje: string) =>
  res.status(status).json({ ok: false, message: mensaje });

// PASO 1: SOLICITAR CÓDIGO DE RECUPERACIÓN
export const solicitarCambioPassword = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      ok: false,
      errors: errors.array(),
    });
  }

  const useremail = String(req.body.useremail).trim();
  const mensajeGenerico =
    "Si el correo está registrado, se envió un código de verificación.";

  try {
    const usuario = await Usuario.findOne({
      where: { useremail },
    });

    // No revelar si el correo está registrado.
    if (!usuario || usuario.userest !== "ACT") {
      return res.json({
        ok: true,
        message: mensajeGenerico,
      });
    }

    // Evitar solicitudes repetidas durante 60 segundos.
    const reciente = await CambioPassword.findOne({
      where: {
        usercod: usuario.usercod,
        cpest: "PEN",
        cpfchcrea: {
          [Op.gt]: new Date(
            Date.now() - SEGUNDOS_ENTRE_SOLICITUDES * 1000,
          ),
        },
      },
    });

    if (reciente) {
      return responderError(
        res,
        429,
        "Espera un momento antes de solicitar otro código.",
      );
    }

    // Cancelar códigos pendientes anteriores.
    await CambioPassword.update(
      { cpest: "CAN" },
      {
        where: {
          usercod: usuario.usercod,
          cpest: "PEN",
        },
      },
    );

    // Invalidar autorizaciones de recuperación anteriores.
    await TokenRecuperacion.update(
      { token_usado: true },
      {
        where: {
          usercod: usuario.usercod,
          token_usado: false,
        },
      },
    );

    const codigo = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const ahora = new Date();

    // cppswd es obligatorio en tu tabla.
    // Se guarda un hash aleatorio temporal, no la contraseña del usuario.
    const hashTemporal = await argon2.hash(
      randomBytes(32).toString("hex"),
      { type: argon2.argon2id },
    );

    const registro = await CambioPassword.create({
      usercod: usuario.usercod,
      cpcodigo: await argon2.hash(codigo, {
        type: argon2.argon2id,
      }),
      cppswd: hashTemporal,
      cpfchcrea: ahora,
      cpfchexp: new Date(
        ahora.getTime() + MINUTOS_EXPIRACION * 60 * 1000,
      ),
      cpintentos: 0,
      cpest: "PEN",
    });

    try {
      await enviarCodigoCambioPassword(
        usuario.useremail,
        usuario.username,
        codigo,
        MINUTOS_EXPIRACION,
      );
    } catch (errorCorreo) {
      await registro.destroy();

      console.error("Error enviando código:", errorCorreo);

      return responderError(
        res,
        500,
        "No se pudo enviar el correo con el código.",
      );
    }

    return res.json({
      ok: true,
      message: mensajeGenerico,
    });
  } catch (error) {
    console.error("Error solicitando recuperación:", error);

    return responderError(
      res,
      500,
      "No se pudo procesar la solicitud de recuperación.",
    );
  }
};

// PASO 2: VERIFICAR CÓDIGO Y GENERAR AUTORIZACIÓN TEMPORAL
export const confirmarCambioPassword = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      ok: false,
      errors: errors.array(),
    });
  }

  const useremail = String(req.body.useremail).trim();
  const codigo = String(req.body.codigo);

  const errorGenerico = "Código inválido o expirado.";

  try {
    const usuario = await Usuario.findOne({
      where: { useremail },
    });

    if (!usuario || usuario.userest !== "ACT") {
      return responderError(res, 400, errorGenerico);
    }

    const registro = await CambioPassword.findOne({
      where: {
        usercod: usuario.usercod,
        cpest: "PEN",
      },
      order: [["cpcod", "DESC"]],
    });

    if (!registro) {
      return responderError(res, 400, errorGenerico);
    }

    const fechaExpiracion = new Date(registro.cpfchexp);

    if (Number.isNaN(fechaExpiracion.getTime())) {
      console.error("Fecha de expiración inválida:", registro.cpfchexp);

      return responderError(
        res,
        500,
        "No se pudo comprobar la expiración del código.",
      );
    }

    if (fechaExpiracion.getTime() <= Date.now()) {
      await registro.update({ cpest: "EXP" });

      return responderError(res, 400, errorGenerico);
    }

    if (registro.cpintentos >= MAX_INTENTOS) {
      await registro.update({ cpest: "CAN" });

      return responderError(
        res,
        400,
        "Demasiados intentos. Solicita un nuevo código.",
      );
    }

    const codigoValido = await argon2.verify(
      registro.cpcodigo,
      codigo,
    );

    if (!codigoValido) {
      const intentos = registro.cpintentos + 1;

      await registro.update({
        cpintentos: intentos,
        cpest: intentos >= MAX_INTENTOS ? "CAN" : "PEN",
      });

      return responderError(res, 400, errorGenerico);
    }

    // Generar token aleatorio de recuperación.
    const token = randomBytes(32).toString("hex");

    // Guardar solamente su hash en la base de datos.
    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const ahora = new Date();

    await DB_LACTAXUME.transaction(async (transaction) => {
      // Invalidar autorizaciones anteriores.
      await TokenRecuperacion.update(
        { token_usado: true },
        {
          where: {
            usercod: usuario.usercod,
            token_usado: false,
          },
          transaction,
        },
      );

      // Registrar la autorización temporal.
      await TokenRecuperacion.create(
        {
          usercod: usuario.usercod,
          token_hash: tokenHash,
          token_expiration: new Date(
            ahora.getTime() + MINUTOS_EXPIRACION * 60 * 1000,
          ),
          token_usado: false,
          token_fecha_creacion: ahora,
        },
        { transaction },
      );

      // Marcar el código como utilizado.
      await registro.update(
        { cpest: "USA" },
        { transaction },
      );
    });

    return res.json({
      ok: true,
      message: "Código verificado correctamente.",
      token,
    });
  } catch (error) {
    console.error("Error verificando código:", error);

    return responderError(
      res,
      500,
      "No se pudo verificar el código.",
    );
  }
};

// PASO 3: ACTUALIZAR CONTRASEÑA
export const actualizarCambioPassword = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      ok: false,
      errors: errors.array(),
    });
  }

  const useremail = String(req.body.useremail).trim();
  const token = String(req.body.token);
  const password = String(req.body.password);

  try {
    const usuario = await Usuario.findOne({
      where: { useremail },
    });

    if (!usuario || usuario.userest !== "ACT") {
      return responderError(
        res,
        400,
        "No se pudo completar la recuperación.",
      );
    }

    const mismaPassword = await argon2.verify(
      usuario.userpswd,
      password,
    );

    if (mismaPassword) {
      return responderError(
        res,
        400,
        "La nueva contraseña no puede ser igual a la actual.",
      );
    }

    const tokenHash = createHash("sha256")
      .update(token)
      .digest("hex");

    const ahora = new Date();

    await DB_LACTAXUME.transaction(async (transaction) => {
      const autorizacion = await TokenRecuperacion.findOne({
        where: {
          usercod: usuario.usercod,
          token_hash: tokenHash,
          token_usado: false,
          token_expiration: {
            [Op.gt]: ahora,
          },
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!autorizacion) {
        throw new Error("TOKEN_RECUPERACION_INVALIDO");
      }

      const passwordHash = await argon2.hash(password, {
        type: argon2.argon2id,
      });

      await usuario.update(
        {
          userpswd: passwordHash,
          userpswdchg: null,
        },
        { transaction },
      );

      // Consumir el token para impedir su reutilización.
      await autorizacion.update(
        { token_usado: true },
        { transaction },
      );

      // Invalidar cualquier otra autorización del usuario.
      await TokenRecuperacion.update(
        { token_usado: true },
        {
          where: {
            usercod: usuario.usercod,
            token_usado: false,
          },
          transaction,
        },
      );
    });

    return res.json({
      ok: true,
      message: "Contraseña actualizada correctamente.",
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "TOKEN_RECUPERACION_INVALIDO"
    ) {
      return responderError(
        res,
        400,
        "La autorización de recuperación es inválida o ha expirado. Inicia el proceso nuevamente.",
      );
    }

    console.error("Error actualizando contraseña:", error);

    return responderError(
      res,
      500,
      "No se pudo actualizar la contraseña.",
    );
  }
};

export const cambiarPasswordPerfil = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      ok: false,
      errors: errors.array(),
    });
  }

  try {
    const usuarioAutenticado = req.user as {
      Id?: number;
      usercod?: number;
      id?: number;
    };

    const usercod = Number(
      usuarioAutenticado?.Id ??
      usuarioAutenticado?.usercod ??
      usuarioAutenticado?.id
    );

    if (!usercod) {
      return responderError(
        res,
        401,
        "No se pudo identificar al usuario.",
      );
    }

    const {
      passwordActual,
      passwordNueva,
      passwordConfirmar
    } = req.body;

    if (passwordNueva !== passwordConfirmar) {
      return responderError(
        res,
        400,
        "La nueva contraseña y su confirmación no coinciden.",
      );
    }

    const usuario = await Usuario.findByPk(usercod);

    if (!usuario || usuario.userest !== "ACT") {
      return responderError(
        res,
        404,
        "No se encontró el usuario.",
      );
    }

    // Verificar la contraseña actual
    const passwordValida = await argon2.verify(
      usuario.userpswd,
      passwordActual,
    );

    // Mostrar mensaje si la contraseña actual es incorrecta
    if (!passwordValida) {
      return responderError(
        res,
        400,
        "La contraseña actual es incorrecta.",
      );
    }

    if (passwordActual === passwordNueva) {
      return responderError(
        res,
        400,
        "La nueva contraseña debe ser diferente a la actual.",
      );
    }

    // Encriptar la nueva contraseña
    const passwordHash = await argon2.hash(passwordNueva, {
      type: argon2.argon2id,
    });

    await usuario.update({
      userpswd: passwordHash,
      userpswdchg: null,
    });

    return res.json({
      ok: true,
      message: "Contraseña actualizada correctamente.",
    });

  } catch (error) {
    console.error("Error cambiando contraseña desde el perfil:", error);

    return responderError(
      res,
      500,
      "No se pudo cambiar la contraseña.",
    );
  }
};