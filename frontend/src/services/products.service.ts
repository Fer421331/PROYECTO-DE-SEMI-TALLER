import api from "./api";
import axios from "axios";
// ===============================
// INTERFACES
// ===============================

export interface Producto {
    producto_id: number;
    categoria_id: number;
    producto_sku: string;
    producto_nombre: string;
    producto_slug: string;
    producto_descripcion: string | null;
    producto_costo: number;
    producto_precio: number;
    producto_stock: number;
    producto_activo: string;
    producto_estado: string;
}

export interface Categoria {
    categoria_id: number;
    categoria_nombre: string;
    categoria_descripcion: string | null;
    categoria_estado: string;
}

export interface ProductoImagen {
  imagen_id: number;
  producto_id: number;
  imagen_ruta?: string;
  imagen_principal: boolean;
  imagen_orden: number;
  imagen_estado: string;
}

export interface ImagenOrden {
  imagen_id: number;
  imagen_orden: number;
}


// ===============================
// OBTENER DATOS DE LA RESPUESTA
// ===============================

const obtenerDatos = (respuesta: any) => {
    return respuesta?.success?.data ??
        respuesta?.data ??
        respuesta;
};

// ===============================
// OBTENER TODOS LOS PRODUCTOS
// ===============================

export const getProductos = async (): Promise<Producto[]> => {
    const respuesta = await api.get("/productos/all");

    return obtenerDatos(respuesta.data);
};

// ===============================
// OBTENER TODAS LAS CATEGORÍAS
// ===============================

export const getCategorias = async (): Promise<Categoria[]> => {
    const respuesta = await api.get("/categorias/all");

    return obtenerDatos(respuesta.data);
};

// ===============================
// OBTENER IMÁGENES DE PRODUCTOS
// ===============================

export const getProductoImagenes = async (): Promise<ProductoImagen[]> => {
    const respuesta = await api.get("/producto-imagenes/all");

    return obtenerDatos(respuesta.data);
};

// ===============================
// DESACTIVAR PRODUCTO
// ===============================

export const desactivarProducto = async (
    id: number
): Promise<void> => {

    await api.put(`/productos/update?id=${id}`, {
        producto_activo: "INA",
        producto_estado: "INA"
    });
};

export const getErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;
    return (
      data?.error?.message?.value ??
      data?.errors?.[0]?.msg ??
      (typeof data?.message === "string" ? data.message : undefined) ??
      fallback
    );
  }
  return err instanceof Error ? err.message : fallback;
};

// URL del proxy del backend (devuelve la imagen desde Drive)
export const getImagenUrl = (id: number): string =>
  `${api.defaults.baseURL ?? ""}/producto-imagenes/file?id=${id}`;

export const getImagenesPorProducto = async (productoId: number): Promise<ProductoImagen[]> => {
  const respuesta = await api.get("/producto-imagenes/by-product", {
    params: { producto_id: productoId },
  });
  return obtenerDatos(respuesta.data);
};

export const subirImagenProducto = async (
  data: {
    producto_id: number;
    imagen_orden: number;
    imagen_principal: boolean;
    imagen_estado: "ACT" | "INA";
  },
  archivo: File
): Promise<void> => {
  const formData = new FormData();
  formData.append("producto_id", String(data.producto_id));
  formData.append("imagen_orden", String(data.imagen_orden));
  formData.append("imagen_principal", String(data.imagen_principal));
  formData.append("imagen_estado", data.imagen_estado);
  formData.append("imagen", archivo);

  // Timeout propio: subir a Drive puede pasar de 10 s
    await api.post("/producto-imagenes/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60000,
  });
};

export const actualizarImagenProducto = async (
  id: number,
  data: Partial<{
    imagen_orden: number;
    imagen_principal: boolean;
    imagen_estado: "ACT" | "INA";
  }>
): Promise<void> => {
  await api.put("/producto-imagenes/update", data, { params: { id } });
};

export const eliminarImagenProducto = async (id: number): Promise<void> => {
  await api.delete("/producto-imagenes/delete", { params: { id } });
};

export const reordenarImagenesProducto = async (
  productoId: number,
  items: ImagenOrden[]
): Promise<void> => {
  await api.put("/producto-imagenes/reorder", { producto_id: productoId, items });
};