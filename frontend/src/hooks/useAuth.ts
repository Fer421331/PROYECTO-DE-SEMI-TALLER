import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

export interface UsuarioSesion {
  nombre?: string;
  [clave: string]: unknown;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth debe utilizarse dentro de un AuthProvider."
    );
  }

  return {
    // Propiedades originales
    ...context,

    // Compatibilidad con el segundo sistema
    usuario: context.user,
    estaLogueado: context.isAuthenticated,
    cerrarSesion: context.logout,
  };
}

export default useAuth;
