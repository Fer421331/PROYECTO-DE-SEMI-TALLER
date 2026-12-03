import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import "./Footer.css";

function Footer() {

    const { estaLogueado, roles, isLoading } = useAuth();

    const esAdministrador =
        estaLogueado && roles.includes("ADM");

    return (

        <footer className="footer">

            <div className="footer-container">

                <div className="footer-section footer-brand">

                    <h2>Lácteos Axúme</h2>

                    <p>
                        Productos lácteos de calidad para compartir
                        frescura y sabor en cada momento.
                    </p>

                </div>

                <div className="footer-section">

                    <h3>Enlaces rápidos</h3>

                    <ul>

                        <li>
                            <Link to="/">Inicio</Link>
                        </li>

                        <li>
                            <Link to="/catalog">Catálogo</Link>
                        </li>

                        {!isLoading && estaLogueado && (
                            <>
                                <li>
                                    <Link to="/favorites">
                                        Favoritos
                                    </Link>
                                </li>

                                <li>
                                    <Link to="/carrito">
                                        Carrito
                                    </Link>
                                </li>

                                {esAdministrador && (
                                    <li>
                                        <Link to="/admin/panel">
                                            Panel administrativo
                                        </Link>
                                    </li>
                                )}
                            </>
                        )}

                        {!isLoading && !estaLogueado && (
                            <>
                                <li>
                                    <Link to="/login">
                                        Iniciar sesión
                                    </Link>
                                </li>

                                <li>
                                    <Link to="/register">
                                        Crear cuenta
                                    </Link>
                                </li>
                            </>
                        )}

                    </ul>

                </div>

                <div className="footer-section">

                    <h3>Contáctanos</h3>

                    <ul>
                        <li>Teléfono: +504 0000-0000</li>
                        <li>Correo: info@lacteosaxume.com</li>
                        <li>Honduras</li>
                    </ul>

                </div>

                <div className="footer-section">

                    <h3>Redes sociales</h3>

                    <div className="footer-social">

                        <a href="#" aria-label="Facebook">
                            Facebook
                        </a>

                        <a href="#" aria-label="Instagram">
                            Instagram
                        </a>

                    </div>

                </div>

            </div>

            <div className="footer-bottom">

                <p>
                    © {new Date().getFullYear()} Lácteos Axúme.
                    Todos los derechos reservados.
                </p>

            </div>

        </footer>

    );

}

export default Footer;
