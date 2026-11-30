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

interface BackendErrorResponse {
  error?: {
    message?: {
      value?: string;
    };
  };
  errors?: Array<{ msg?: string; message?: string }>;
}

const obtenerMensajeError = (error: unknown, fallback: string): string => {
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
};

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
}

export const obtenerMisPermisos = async (token: string): Promise<string[]> => {
  const response = await api.get<PermissionsResponse>('/auth/permissions', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data.permissions;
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
