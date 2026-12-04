import { Request, Response } from "express";
import { validationResult } from "express-validator";
import Venta from "../../models/modeloVenta.js";
import { errorResponse, successResponse } from "../../utils/sendResponses.js";
import VentaDetalle from "../../models/modeloVentaDetalle.js";
import {
  procesarCompraDelCarrito,
  ErrorNegocio,
} from "../../services/servicioCheckout.js";

export const obtenerVentas = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const ventas = await Venta.findAll({
      order: [["venta_id", "ASC"]],
    });

    return res.json(successResponse(ventas, "Ventas encontradas"));
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Error al listar las ventas";
    return res.status(500).json(errorResponse(msg));
  }
};

export const obtenerVentaPorId = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { venta_id } = req.query;

  try {
    const venta = await Venta.findByPk(venta_id as string);

    if (!venta) {
      return res.status(404).json(errorResponse("Venta no encontrada"));
    }

    return res.json(successResponse(venta, "Venta encontrada"));
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Error al obtener la venta";
    return res.status(500).json(errorResponse(msg));
  }
};

export const crearVenta = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const nuevaVenta = await Venta.create(req.body);

    return res
      .status(201)
      .json(successResponse(nuevaVenta, "Venta creada correctamente"));
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Error al crear la venta";
    return res.status(500).json(errorResponse(msg));
  }
};

export const actualizarVenta = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { venta_id } = req.query;

  try {
    const venta = await Venta.findByPk(venta_id as string);

    if (!venta) {
      return res.status(404).json(errorResponse("Venta no encontrada"));
    }

    await venta.update(req.body);

    return res.json(successResponse(venta, "Venta actualizada correctamente"));
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Error al actualizar la venta";
    return res.status(500).json(errorResponse(msg));
  }
};

export const eliminarVenta = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { venta_id } = req.query;

  try {
    const venta = await Venta.findByPk(venta_id as string);

    if (!venta) {
      return res.status(404).json(errorResponse("Venta no encontrada"));
    }

    await venta.destroy();

    return res.json(successResponse(null, "Venta eliminada correctamente"));
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Error al eliminar la venta";
    return res.status(500).json(errorResponse(msg));
  }
};

export const checkoutCarrito = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    // El usuario sale del token, no del body, para que nadie pueda
    // hacer checkout con el carrito de otra persona.
    const usuario = req.user as { Id?: number };
    if (!usuario?.Id) {
      return res.status(401).json(errorResponse("Usuario no identificado"));
    }

    const { direccion_texto, metodo_pago_id, venta_observaciones } = req.body;

    const { venta, correoEnviado } = await procesarCompraDelCarrito({
      usercod: Number(usuario.Id),
      direccion_texto: String(direccion_texto).trim(),
      metodo_pago_id: Number(metodo_pago_id),
      observaciones: venta_observaciones,
    });

    return res
      .status(201)
      .json(
        successResponse(
          { venta, correoEnviado },
          "Compra realizada correctamente",
        ),
      );
  } catch (error) {
    // Errores de negocio (carrito vacío, sin stock, etc.): 400 en vez de 500
    if (error instanceof ErrorNegocio) {
      return res.status(400).json(errorResponse(error.message));
    }
    const msg =
      error instanceof Error ? error.message : "Error al procesar la compra";
    return res.status(500).json(errorResponse(msg));
  }
};

export const obtenerHistorialUsuario = async (
  req: Request,
  res: Response,
): Promise<Response> => {
  try {
    const usuario = req.user as { Id?: number };

    if (!usuario?.Id) {
      return res.status(401).json(errorResponse("Usuario no identificado"));
    }

    const ventas = await Venta.findAll({
      where: { usercod: usuario.Id },
      order: [["venta_fecha", "DESC"]],
    });

    const historial = await Promise.all(
      ventas.map(async (venta) => {
        const productos = await VentaDetalle.findAll({
          where: { venta_id: venta.venta_id },
        });

        return {
          ...venta.toJSON(),
          productos,
        };
      }),
    );

    return res.json(
      successResponse(historial, "Historial de compras encontrado"),
    );
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : "Error al obtener el historial";

    return res.status(500).json(errorResponse(msg));
  }
};