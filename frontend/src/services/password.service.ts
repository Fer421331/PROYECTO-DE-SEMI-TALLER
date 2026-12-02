import api from "./api";

export const cambiarPasswordPerfil = async (
    passwordActual: string,
    passwordNueva: string,
    passwordConfirmar: string
) => {
    const respuesta = await api.post(
        "/cambio-password/perfil",
        {
            passwordActual,
            passwordNueva,
            passwordConfirmar
        }
    );

    return respuesta.data;
};