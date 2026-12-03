
import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import DireccionUsuario from '../../models/modeloDireccionUsuario.js';
import { errorResponse, successResponse } from '../../utils/sendResponses.js';

// Obtener el ID del usuario autenticado
const obtenerUsuarioAutenticado = (req: Request): number | null => {
  const usuario = req.user as { Id?: number } | undefined;

  return usuario?.Id ?? null;
};

// Obtener todas las direcciones (uso administrativo)
export const obtenerDireccionesUsuario = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const direcciones = await DireccionUsuario.findAll({
      order: [['direccion_id', 'ASC']],
    });

    return res.json(
      successResponse(direcciones, 'Direcciones encontradas'),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al listar las direcciones';

    return res.status(500).json(errorResponse(msg));
  }
};

// Obtener las direcciones del usuario autenticado
export const obtenerMisDirecciones = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const usuarioId = obtenerUsuarioAutenticado(req);

  if (!usuarioId) {
    return res.status(401).json(
      errorResponse('Usuario no identificado'),
    );
  }

  try {
    const direcciones = await DireccionUsuario.findAll({
      where: { usercod: usuarioId },
      order: [['direccion_id', 'ASC']],
    });

    return res.json(
      successResponse(direcciones, 'Direcciones encontradas'),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al listar las direcciones';

    return res.status(500).json(errorResponse(msg));
  }
};

// Obtener una dirección específica del usuario autenticado
export const obtenerDireccionesUsuarioPorId = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const usuarioId = obtenerUsuarioAutenticado(req);

  if (!usuarioId) {
    return res.status(401).json(
      errorResponse('Usuario no identificado'),
    );
  }

  try {
    const id = Number(req.query.id);

    const direccion = await DireccionUsuario.findOne({
      where: {
        direccion_id: id,
        usercod: usuarioId,
      },
    });

    if (!direccion) {
      return res.status(404).json(
        errorResponse('Dirección no encontrada'),
      );
    }

    return res.json(
      successResponse(direccion, 'Dirección encontrada'),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al buscar la dirección';

    return res.status(500).json(errorResponse(msg));
  }
};

// Crear dirección para el usuario autenticado
export const crearDireccionesUsuario = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const usuarioId = obtenerUsuarioAutenticado(req);

  if (!usuarioId) {
    return res.status(401).json(
      errorResponse('Usuario no identificado'),
    );
  }

  const {
    direccion_alias,
    direccion_texto,
    direccion_receptor,
    direccion_telefono,
    direccion_departamento,
    direccion_ciudad,
    id_ruta,
    direccion_detalle,
    direccion_referencia,
    direccion_predeterminada,
    direccion_estado,
  } = req.body;

  try {
    if (
      !direccion_alias ||
      !direccion_receptor ||
      !direccion_telefono ||
      !direccion_departamento ||
      !direccion_ciudad ||
      !id_ruta ||
      !direccion_detalle ||
      !direccion_estado
    ) {
      return res.status(400).json(
        errorResponse('Faltan campos obligatorios para crear la dirección'),
      );
    }

    const nuevaDireccion = await DireccionUsuario.create({
      usercod: usuarioId,
      direccion_alias,
      direccion_texto,
      direccion_receptor,
      direccion_telefono,
      direccion_departamento,
      direccion_ciudad,
      id_ruta,
      direccion_detalle,
      direccion_referencia,
      direccion_predeterminada,
      direccion_estado,
    });

    return res.status(201).json(
      successResponse(
        nuevaDireccion,
        'Dirección creada correctamente',
      ),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al crear la dirección';

    return res.status(500).json(errorResponse(msg));
  }
};

// Actualizar dirección del usuario autenticado
export const actualizarDireccionesUsuario = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const usuarioId = obtenerUsuarioAutenticado(req);

  if (!usuarioId) {
    return res.status(401).json(
      errorResponse('Usuario no identificado'),
    );
  }

  const id = Number(req.query.id);

  const {
    direccion_alias,
    direccion_texto,
    direccion_receptor,
    direccion_telefono,
    direccion_departamento,
    direccion_ciudad,
    id_ruta,
    direccion_detalle,
    direccion_referencia,
    direccion_predeterminada,
    direccion_estado,
  } = req.body;

  try {
    const direccion = await DireccionUsuario.findOne({
      where: {
        direccion_id: id,
        usercod: usuarioId,
      },
    });

    if (!direccion) {
      return res.status(404).json(
        errorResponse('Dirección no encontrada'),
      );
    }

    if (direccion_alias !== undefined) {
      direccion.direccion_alias = direccion_alias;
    }

    if (direccion_texto !== undefined) {
      direccion.direccion_texto = direccion_texto;
    }

    if (direccion_receptor !== undefined) {
      direccion.direccion_receptor = direccion_receptor;
    }

    if (direccion_telefono !== undefined) {
      direccion.direccion_telefono = direccion_telefono;
    }

    if (direccion_departamento !== undefined) {
      direccion.direccion_departamento = direccion_departamento;
    }

    if (direccion_ciudad !== undefined) {
      direccion.direccion_ciudad = direccion_ciudad;
    }

    if (id_ruta !== undefined) {
      direccion.id_ruta = id_ruta;
    }

    if (direccion_detalle !== undefined) {
      direccion.direccion_detalle = direccion_detalle;
    }

    if (direccion_referencia !== undefined) {
      direccion.direccion_referencia = direccion_referencia;
    }

    if (direccion_predeterminada !== undefined) {
      direccion.direccion_predeterminada = direccion_predeterminada;
    }

    if (direccion_estado !== undefined) {
      direccion.direccion_estado = direccion_estado;
    }

    await direccion.save();

    return res.json(
      successResponse(
        direccion,
        'Dirección actualizada correctamente',
      ),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al actualizar la dirección';

    return res.status(500).json(errorResponse(msg));
  }
};

// Eliminar dirección del usuario autenticado
export const eliminarDireccionesUsuario = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const usuarioId = obtenerUsuarioAutenticado(req);

  if (!usuarioId) {
    return res.status(401).json(
      errorResponse('Usuario no identificado'),
    );
  }

  const id = Number(req.query.id);

  try {
    const direccion = await DireccionUsuario.findOne({
      where: {
        direccion_id: id,
        usercod: usuarioId,
      },
    });

    if (!direccion) {
      return res.status(404).json(
        errorResponse('Dirección no encontrada'),
      );
    }

    await direccion.destroy();

    return res.json(
      successResponse(null, 'Dirección eliminada correctamente'),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'Error al eliminar la dirección';

    return res.status(500).json(errorResponse(msg));
  }
};
