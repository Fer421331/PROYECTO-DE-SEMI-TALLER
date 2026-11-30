import axios from 'axios';
import api, { publicApi } from './api';

export interface AuthUser {
  id: number;
  email: string;
  nombre: string;
  funciones: string[];
}

export interface LoginResponse {
  ok: true;
  token: string;
  user: AuthUser;
}

const obtenerMensajeError = (
  error: unknown,
  fallback: string,
): string => {
  if (axios.isAxiosError<BackendErrorResponse>(error)) {
    const data = error.response?.data;

    const validationMessage =
      data?.errors?.[0]?.msg ??
      data?.errors?.[0]?.message;

    if (typeof data?.message === 'string') {
      return data.message;
    }

    return (
      data?.error?.message?.value ??
      validationMessage ??
      (error.code === 'ECONNABORTED'
        ? 'El servidor tardó demasiado en responder.'
        : fallback)
    );
  }

  return error instanceof Error ? error.message : fallback;
};

export interface SolicitarCodigoResponse {
  ok: true;
  message: string;
}

export interface VerificarCodigoResponse {
  ok: true;
  message: string;
  token: string;
}

export interface SolicitarCodigoPayload {
  useremail: string;
}

export interface ConfirmarCambioPasswordPayload {
  useremail: string;
  codigo: string;
}

export interface ActualizarPasswordPayload {
  useremail: string;
  token: string;
  password: string;
}

/*const obtenerMensajeError = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError<BackendErrorResponse>(error)) {
    const data = error.response?.data;
    const validationMessage = data?.errors?.[0]?.msg ?? data?.errors?.[0]?.message;
    if (error.response?.status === 401) {
      return 'El servidor requiere una sesión iniciada para realizar esta operación. El backend protege esta ruta.';
    }
    if (error.response?.status === 409) {
      return 'Ya existe una cuenta con ese correo electrónico.';
    }
    return data?.error?.message?.value ?? validationMessage ??
      (error.code === 'ECONNABORTED'
        ? 'El servidor tardó demasiado en responder.'
        : fallback);
  }
  return error instanceof Error ? error.message : fallback;
};*/

export const iniciarSesion = async (
  user: string,
  password: string,
): Promise<LoginResponse> => {
  try {
    const response = await api.post<LoginResponse>('/auth/login', { user, password });
    return response.data;
  } catch (error: unknown) {
    throw new Error(obtenerMensajeError(error, 'No se pudo conectar con el servidor.'));
  }
};

export interface PermissionsResponse {
  ok: true;
  permissions: string[];
  roles: string[];
}

export const obtenerMisPermisos = async (
  token: string
): Promise<PermissionsResponse> => {

  const response = await api.get<PermissionsResponse>(
    '/auth/permissions',
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};

export interface SolicitarCambioPasswordPayload {
  useremail: string;
  password: string;
}

export const solicitarCambioPassword = async (
  payload: SolicitarCambioPasswordPayload,
): Promise<void> => {
  try {
    await api.post('/cambio-password/solicitar', payload);
  } catch (error: unknown) {
    throw new Error(obtenerMensajeError(error, 'No se pudo solicitar el cambio de contraseña.'));
  }
};

export interface ConfirmarCambioPasswordPayload {
  useremail: string;
  codigo: string;
}

export const confirmarCambioPassword = async (
  payload: ConfirmarCambioPasswordPayload,
): Promise<void> => {
  try {
    await api.post('/cambio-password/confirmar', payload);
  } catch (error: unknown) {
    throw new Error(obtenerMensajeError(error, 'No se pudo verificar el código.'));
  }
};

export interface CrearUsuarioPayload {
  useremail: string;
  username: string;
  password: string;
}

export const crearCuentaCliente = async (
  payload: CrearUsuarioPayload,
): Promise<void> => {
  try {
    await publicApi.post('/usuarios/create', payload);
  } catch (error: unknown) {
    throw new Error(
      obtenerMensajeError(error, 'No se pudo crear la cuenta.')
    );
  }
};

//RECCUPERACIÓN DE CONTRASEÑA

// PASO 1
export const solicitarCodigoRecuperacion = async (
  useremail: string,
): Promise<void> => {
  try {
    await publicApi.post<SolicitarCodigoResponse>(
      '/cambio-password/solicitar',
      { useremail },
    );
  } catch (error: unknown) {
    throw new Error(
      obtenerMensajeError(
        error,
        'No se pudo enviar el código de recuperación.',
      ),
    );
  }
};

// PASO 2
export const verificarCodigoRecuperacion = async (
  payload: ConfirmarCambioPasswordPayload,
): Promise<VerificarCodigoResponse> => {
  try {
    const response = await publicApi.post<VerificarCodigoResponse>(
      '/cambio-password/confirmar',
      payload,
    );

    return response.data;
  } catch (error: unknown) {
    throw new Error(
      obtenerMensajeError(
        error,
        'No se pudo verificar el código.',
      ),
    );
  }
};

// PASO 3
export const actualizarPasswordRecuperacion = async (
  payload: ActualizarPasswordPayload,
): Promise<void> => {
  try {
    await publicApi.post(
      '/cambio-password/actualizar',
      payload,
    );
  } catch (error: unknown) {
    throw new Error(
      obtenerMensajeError(
        error,
        'No se pudo actualizar la contraseña.',
      ),
    );
  }
};