import axios from "axios";
import api from "./api";


export interface ProductoImagen {
  imagen_id: number;
  producto_id: number;
  imagen_drive_id: string;
  imagen_ruta: string;
  imagen_principal: boolean;
  imagen_orden: number;
  imagen_estado: "ACT" | "INA";
}

export interface ProductoImagenInput {
  producto_id: number;
  imagen_principal: boolean;
  imagen_orden: number;
  imagen_estado: "ACT" | "INA";
}

interface ApiSuccess<T> {
  success: {
    code: number;
    data: T;
    message: { value: string };
  };
}

// Ajusta al prefijo con el que montaste el router en el backend
const BASE = "/producto-imagen";

// Extrae el mensaje real que devuelve el backend
export const getErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;
    return (
      data?.error?.message?.value ?? // formato de errorResponse
      data?.errors?.[0]?.msg ?? // express-validator
      (typeof data?.message === "string" ? data.message : undefined) ??
      fallback
    );
  }
  return err instanceof Error ? err.message : fallback;
};

// URL del proxy del backend que devuelve la imagen desde Drive
export const getImagenUrl = (id: number): string =>
  `${api.defaults.baseURL ?? ""}${BASE}/file?id=${id}`;

// Obtener todas
export const getProductoImagenes = async (): Promise<ProductoImagen[]> => {
  const response = await api.get<ApiSuccess<ProductoImagen[]>>(`${BASE}/all`);
  return response.data.success.data;
};

// Subir a Drive y registrar
export const createProductoImagen = async (
  data: ProductoImagenInput,
  archivo: File,
): Promise<ProductoImagen> => {
  const formData = new FormData();
  formData.append("producto_id", String(data.producto_id));
  formData.append("imagen_principal", String(data.imagen_principal));
  formData.append("imagen_orden", String(data.imagen_orden));
  formData.append("imagen_estado", data.imagen_estado);
  formData.append("imagen", archivo); // mismo nombre que subirArchivo.single('imagen')

  // Sin Content-Type manual: el navegador agrega el boundary.
  // Timeout propio porque subir a Drive puede pasar de 10 s.
  const response = await api.post<ApiSuccess<ProductoImagen>>(
    `${BASE}/upload`,
    formData,
    { timeout: 60000 },
  );
  return response.data.success.data;
};

// Actualizar datos (no cambia el archivo)
export const updateProductoImagen = async (
  id: number,
  data: ProductoImagenInput,
): Promise<ProductoImagen> => {
  const response = await api.put<ApiSuccess<ProductoImagen>>(
    `${BASE}/update?id=${id}`,
    data,
  );
  return response.data.success.data;
};

// Eliminar (también la borra de Drive)
export const deleteProductoImagen = async (id: number): Promise<void> => {
  await api.delete(`${BASE}/delete?id=${id}`);
};