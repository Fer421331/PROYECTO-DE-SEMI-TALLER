
import { useAuth } from "../../context/AuthContext";
import "./InactivityWarning.css";

export default function InactivityWarning() {

    const {
        showInactivityWarning,
        secondsUntilLogout,
        continuarSesion,
    } = useAuth();

    if (!showInactivityWarning) return null;

    return (
        <div className="inactivity-overlay">
            <div className="inactivity-modal">

                <h2>Tu sesión está por expirar</h2>

                <p>
                    Por seguridad, tu sesión se cerrará
                    automáticamente por inactividad.
                </p>

                <h3>
                    Tiempo restante: {secondsUntilLogout} segundos
                </h3>

                <button onClick={continuarSesion}>
                    Continuar sesión
                </button>

            </div>
        </div>
    );
}
