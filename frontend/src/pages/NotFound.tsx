import { Link } from "react-router-dom";
import "./NotFound.css";

export default function NotFound() {
    return (
        <main className="error-page">
            <section className="error-card">

                <div className="error-icon error-icon-404">
                    <span>?</span>
                </div>

                <span className="error-code">404</span>

                <h1>Página no encontrada</h1>

                <p className="error-description">
                    ¡Ups! Parece que la página que buscas no existe
                    o ha sido movida.
                </p>

                <p className="error-help">
                    Verifica que la dirección sea correcta o regresa
                    al inicio para continuar navegando.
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