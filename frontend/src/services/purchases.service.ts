import api from "./api";

export const obtenerHistorialCompras = async () => {
    const respuesta = await api.get("/ventas/historial");

    return respuesta.data.success.data;
};