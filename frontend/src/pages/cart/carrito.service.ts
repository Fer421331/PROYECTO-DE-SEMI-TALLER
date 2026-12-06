import api from "../../services/api";

export interface ProductoResumen {
  producto_id: number;
  producto_nombre: string;
  producto_sku?: string;
}

export interface CarritoDetalle {
  detalle_id: number;
  carrito_id: number;
  producto_id: number;
  cantidad: number;
  precio_unitario: string | number;
  subtotal: string | number;
  descuento: string | number;
  producto?: ProductoResumen;
}

export interface Carrito {
  carrito_id: number;
  usercod: number;
  carrito_estado: "ACT" | "INA";
  carrito_fecha_creacion: string;
  carrito_fecha_actualizacion: string;
}

export interface MetodoPago {
  metodo_pago_id: number;
  metodo_nombre: string;
  metodo_descripcion?: string | null;
  metodo_estado?: string;
}

export interface CheckoutPayload {
  direccion_texto: string;
  metodo_pago_id: number;
  venta_observaciones?: string;
}

export interface VentaCheckout {
  venta_id: number;
  usercod: number;
  metodo_pago_id: number;
  venta_fecha: string;
  venta_subtotal: string | number;
  venta_impuesto: string | number;
  venta_descuento: string | number;
  venta_total: string | number;
  venta_estado: string;
  venta_observaciones?: string | null;
}

interface ApiSuccess<T> {
  success: { code: number; data: T; message: { value: string } };
}

export const PAYPAL_HNL_USD_RATE = 24.7;

export const getCarritoActivoPorUsuario = async (usercod: number): Promise<Carrito | null> => {
  const response = await api.get<ApiSuccess<Carrito[]>>("/carrito/all");
  const carritos = response.data.success.data ?? [];
  return (
    carritos
      .filter((item) => Number(item.usercod) === usercod && item.carrito_estado?.trim() === "ACT")
      .sort((a, b) => b.carrito_id - a.carrito_id)[0] ?? null
  );
};

export const getDetallesPorCarrito = async (carritoId: number): Promise<CarritoDetalle[]> => {
  const response = await api.get<ApiSuccess<CarritoDetalle[]>>("/carrito-detalle/all");
  return (response.data.success.data ?? []).filter((item) => Number(item.carrito_id) === carritoId);
};

export const updateCantidadDetalle = async (detalleId: number, cantidad: number): Promise<CarritoDetalle> => {
  const response = await api.put<ApiSuccess<CarritoDetalle>>(`/carrito-detalle/?id=${detalleId}`, { cantidad });
  return response.data.success.data;
};

export const deleteDetalle = async (detalleId: number): Promise<void> => {
  await api.delete(`/carrito-detalle/?id=${detalleId}`);
};

export const getMetodosPago = async (): Promise<MetodoPago[]> => {
  const response = await api.get<ApiSuccess<MetodoPago[]>>("/metodos-pago/all");
  return (response.data.success.data ?? []).filter((method) => !method.metodo_estado || method.metodo_estado.trim() === "ACT");
};

export const checkoutCarrito = async (payload: CheckoutPayload): Promise<{ venta: VentaCheckout; correoEnviado: boolean }> => {
  const response = await api.post<ApiSuccess<{ venta: VentaCheckout; correoEnviado: boolean }>>("/ventas/checkout", payload);
  return response.data.success.data;
};
