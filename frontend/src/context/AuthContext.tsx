import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  iniciarSesion,
  obtenerMisPermisos,
  type AuthUser,
} from "../services/auth.service";

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  permisos: string[];
  roles: string[];
  isAuthenticated: boolean;
  isLoading: boolean;
  hasPermission: (permission: string) => boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<
  AuthContextValue | undefined
>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

const readStoredUser = (): AuthUser | null => {
  try {
    const storedUser = localStorage.getItem("usuario");

    return storedUser
      ? (JSON.parse(storedUser) as AuthUser)
      : null;

  } catch {
    localStorage.removeItem("usuario");
    localStorage.removeItem("token");
    return null;
  }
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [token, setToken] = useState<string | null>(
    () => localStorage.getItem("token")
  );

  const [user, setUser] = useState<AuthUser | null>(
    readStoredUser
  );

  const [permisos, setPermisos] = useState<string[]>([]);
  const [roles, setRoles] = useState<string[]>([]);

  const [isLoading, setIsLoading] = useState(
    () => Boolean(
      localStorage.getItem("token") &&
      localStorage.getItem("usuario")
    )
  );

  // Consultar permisos cuando exista una sesión
  useEffect(() => {
    let activo = true;

    const cargarPermisos = async () => {
      if (!token || !user) {
        setPermisos([]);
        setRoles([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const respuesta = await obtenerMisPermisos(token);

        if (activo) {
          setPermisos(respuesta.permissions);
          setRoles(respuesta.roles);
        }
      } catch (error) {
        console.error("Error al cargar permisos:", error);

        if (activo) {
          setPermisos([]);
          setRoles([]);
        }
      } finally {
        if (activo) {
          setIsLoading(false);
        }
      }
    };

    cargarPermisos();

    return () => {
      activo = false;
    };
  }, [token, user]);

  // Iniciar sesión
  const login = useCallback(
    async (username: string, password: string) => {
      const response = await iniciarSesion(username, password);

      localStorage.setItem("token", response.token);
      localStorage.setItem(
        "usuario",
        JSON.stringify(response.user)
      );

      setIsLoading(true);
      setToken(response.token);
      setUser(response.user);
    },
    []
  );

  // Cerrar sesión
  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");

    setToken(null);
    setUser(null);
    setPermisos([]);
    setIsLoading(false);
  }, []);

  // Comprobar si tiene una función
  const hasPermission = useCallback(
    (permission: string) => {
      return permisos.includes(permission);
    },
    [permisos]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      permisos,
      roles,
      isAuthenticated: Boolean(token && user),
      isLoading,
      hasPermission,
      login,
      logout,
    }),
    [
      user,
      token,
      permisos,
      roles,
      isLoading,
      hasPermission,
      login,
      logout,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
