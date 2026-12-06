import {
    createContext,
    useCallback,
    useContext,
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

// ==========================================
// CONFIGURACIÓN DE INACTIVIDAD
// ==========================================

const TIEMPO_INACTIVIDAD = 15 * 60 * 1000; // 15 minutos
const TIEMPO_ADVERTENCIA = 60 * 1000;       // 1 minuto
const CLAVE_ACTIVIDAD = "ultimaActividad";

// ==========================================
// INTERFAZ DEL CONTEXTO
// ==========================================

interface AuthContextValue {
    user: AuthUser | null;
    token: string | null;
    permisos: string[];
    roles: string[];
    isAuthenticated: boolean;
    isLoading: boolean;
    showInactivityWarning: boolean;
    secondsUntilLogout: number;
    hasPermission: (permission: string) => boolean;
    login: (username: string, password: string) => Promise<void>;
    logout: () => void;
    continuarSesion: () => void;
}

// ==========================================
// CONTEXTO
// ==========================================

export const AuthContext = createContext<
    AuthContextValue | undefined
>(undefined);

// ==========================================
// PROPIEDADES DEL PROVIDER
// ==========================================

interface AuthProviderProps {
    children: ReactNode;
}

// ==========================================
// OBTENER USUARIO ALMACENADO
// ==========================================

const readStoredUser = (): AuthUser | null => {
    try {
        const storedUser = localStorage.getItem("usuario");

        return storedUser
            ? (JSON.parse(storedUser) as AuthUser)
            : null;

    } catch (error) {
        console.error("Error al recuperar el usuario:", error);

        localStorage.removeItem("usuario");
        localStorage.removeItem("token");

        return null;
    }
};

// ==========================================
// AUTH PROVIDER
// ==========================================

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

    // Estado de advertencia
    const [showInactivityWarning, setShowInactivityWarning] =
        useState(false);

    const [secondsUntilLogout, setSecondsUntilLogout] =
        useState(60);

    // ==========================================
    // CARGAR PERMISOS
    // ==========================================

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

    // ==========================================
    // CERRAR SESIÓN
    // ==========================================

    const logout = useCallback(() => {

        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
        localStorage.removeItem(CLAVE_ACTIVIDAD);

        setToken(null);
        setUser(null);
        setPermisos([]);
        setRoles([]);
        setIsLoading(false);

        setShowInactivityWarning(false);
        setSecondsUntilLogout(60);

    }, []);

    // ==========================================
    // INICIAR SESIÓN
    // ==========================================

    const login = useCallback(
        async (username: string, password: string) => {

            const response = await iniciarSesion(
                username,
                password
            );

            localStorage.setItem("token", response.token);

            localStorage.setItem(
                "usuario",
                JSON.stringify(response.user)
            );

            localStorage.setItem(
                CLAVE_ACTIVIDAD,
                Date.now().toString()
            );

            sessionStorage.removeItem("logoutReason");

            setIsLoading(true);
            setShowInactivityWarning(false);

            setToken(response.token);
            setUser(response.user);

        },
        []
    );

    // ==========================================
    // REGISTRAR ACTIVIDAD
    // ==========================================

    const continuarSesion = useCallback(() => {

        if (!localStorage.getItem("token")) return;

        localStorage.setItem(
            CLAVE_ACTIVIDAD,
            Date.now().toString()
        );

        setShowInactivityWarning(false);
        setSecondsUntilLogout(60);

    }, []);

    // ==========================================
    // CONTROL DE INACTIVIDAD
    // ==========================================

    useEffect(() => {

        if (!token || !user) return;

        let ultimaEscritura = 0;

        // Inicializar actividad si no existe
        if (!localStorage.getItem(CLAVE_ACTIVIDAD)) {
            localStorage.setItem(
                CLAVE_ACTIVIDAD,
                Date.now().toString()
            );
        }

        // Detectar actividad del usuario
        const registrarActividad = () => {

            const ahora = Date.now();

            // Evitar demasiadas escrituras en localStorage
            if (ahora - ultimaEscritura < 1000) return;

            ultimaEscritura = ahora;

            localStorage.setItem(
                CLAVE_ACTIVIDAD,
                ahora.toString()
            );

            setShowInactivityWarning(false);
            setSecondsUntilLogout(60);
        };

        const eventos = [
            "mousedown",
            "mousemove",
            "keydown",
            "scroll",
            "touchstart",
            "click",
        ];

        eventos.forEach(evento => {
            window.addEventListener(
                evento,
                registrarActividad
            );
        });

        // Verificar el tiempo de inactividad
        const intervalo = window.setInterval(() => {

            const ultimaActividad = Number(
                localStorage.getItem(CLAVE_ACTIVIDAD) || 0
            );

            const tiempoTranscurrido =
                Date.now() - ultimaActividad;

            const tiempoRestante =
                TIEMPO_INACTIVIDAD - tiempoTranscurrido;

            // Expiró la sesión
            if (tiempoRestante <= 0) {

                sessionStorage.setItem(
                    "logoutReason",
                    "inactivity"
                );

                logout();
                return;
            }

            // Mostrar advertencia durante el último minuto
            if (tiempoRestante <= TIEMPO_ADVERTENCIA) {

                setShowInactivityWarning(true);

                setSecondsUntilLogout(
                    Math.ceil(tiempoRestante / 1000)
                );

            } else {

                setShowInactivityWarning(false);
            }

        }, 1000);

        // Sincronizar actividad y cierre entre pestañas
        const sincronizarPestanas = (event: StorageEvent) => {

            if (event.key === "token" && event.newValue === null) {
                logout();
                return;
            }

            if (event.key === CLAVE_ACTIVIDAD) {
                setShowInactivityWarning(false);
            }
        };

        window.addEventListener(
            "storage",
            sincronizarPestanas
        );

        return () => {

            eventos.forEach(evento => {
                window.removeEventListener(
                    evento,
                    registrarActividad
                );
            });

            window.clearInterval(intervalo);

            window.removeEventListener(
                "storage",
                sincronizarPestanas
            );
        };

    }, [token, user, logout]);

    // ==========================================
    // COMPROBAR PERMISOS
    // ==========================================

    const hasPermission = useCallback(
        (permission: string) => {
            return permisos.includes(permission);
        },
        [permisos]
    );

    // ==========================================
    // VALORES DEL CONTEXTO
    // ==========================================

    const value = useMemo<AuthContextValue>(
        () => ({
            user,
            token,
            permisos,
            roles,
            isAuthenticated: Boolean(token && user),
            isLoading,
            showInactivityWarning,
            secondsUntilLogout,
            hasPermission,
            login,
            logout,
            continuarSesion,
        }),
        [
            user,
            token,
            permisos,
            roles,
            isLoading,
            showInactivityWarning,
            secondsUntilLogout,
            hasPermission,
            login,
            logout,
            continuarSesion,
        ]
    );

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

// ==========================================
// HOOK DE AUTENTICACIÓN
// ==========================================

export function useAuth(): AuthContextValue {

    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth debe utilizarse dentro de AuthProvider"
        );
    }

    return context;
}