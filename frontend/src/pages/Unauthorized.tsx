import { Link } from "react-router-dom";
import "./Unauthorized.css";

export default function Unauthorized() {
    return (
        <main className="error-page">
            <section className="error-card">

                <div className="error-icon error-icon-403">
                    <span>!</span>
                </div>

                <span className="error-code">403</span>

                <h1>Acceso denegado</h1>

                <p className="error-description">
                    Lo sentimos, no tienes los permisos necesarios
                    para acceder a esta sección.
                </p>

                <p className="error-help">
                    Si consideras que esto es un error, comunícate
                    con el administrador del sistema.
                </p>

                <div className="error-actions">
                    <Link to="/" className="error-button error-button-primary">
                        Regresar al inicio
                    </Link>

                    <button
                        className="error-button error-button-secondary"
                        onClick={() => window.history.back()}
                    >
                        Volver atrás
                    </button>
                </div>

            </section>
        </main>
    );
}