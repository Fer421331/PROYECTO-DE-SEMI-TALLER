
import { useEffect, useState } from "react";
import "./Profile.css";
import { useAuth } from "../../context/AuthContext";
import { useFavorites } from "../../hooks/useFavorites";
import { useCart } from "../../hooks/useCart";
import { obtenerHistorialCompras } from "../../services/purchases.service";

export default function Profile() {

    const { user } = useAuth();

    const { favoritos } = useFavorites();
    const { totalItems } = useCart();

    const [cantidadCompras, setCantidadCompras] = useState(0);
    const [cantidadFavoritos, setCantidadFavoritos] = useState(0);
    const [cantidadCarrito, setCantidadCarrito] = useState(0);

    // Cargar compras del usuario desde el backend
    useEffect(() => {
        const cargarCompras = async () => {
            try {
                const ventas = await obtenerHistorialCompras();
                setCantidadCompras(ventas.length);
            } catch (error) {
                console.error("Error al cargar las compras:", error);
                setCantidadCompras(0);
            }
        };

        if (user?.id) {
            cargarCompras();
        }
    }, [user?.id]);

    // Actualizar favoritos y carrito
    useEffect(() => {
        setCantidadFavoritos(favoritos.length);
        setCantidadCarrito(totalItems);
    }, [favoritos, totalItems]);

    return (
        <div className="profile-page">

            {/* ENCABEZADO */}
            <div className="profile-header">
                <h1>Mi Perfil</h1>
                <p>Administra tu información personal y tu cuenta.</p>
            </div>

            {/* INFORMACIÓN PERSONAL */}
            <section className="profile-card">

                <div className="profile-card-header">
                    <div className="profile-icon">👤</div>

                    <div>
                        <h2>Información personal</h2>
                        <p>Consulta tus datos personales.</p>
                    </div>
                </div>

                <form className="profile-form">

                    <div className="profile-group">
                        <label>Usuario</label>

                        <input
                            type="text"
                            name="nombre"
                            value={user?.nombre || ""}
                            readOnly
                        />
                    </div>

                    <div className="profile-group">
                        <label>Correo electrónico</label>

                        <input
                            type="email"
                            name="email"
                            value={user?.email || ""}
                            readOnly
                        />
                    </div>

                </form>

            </section>

            {/* RESUMEN DE CUENTA */}
            <section className="profile-summary">

                <div className="profile-section-title">
                    <h2>Resumen de mi cuenta</h2>
                    <p>Consulta tu actividad en nuestra tienda.</p>
                </div>

                <div className="profile-summary-grid">

                    {/* COMPRAS */}
                    <div className="summary-card purchases">
                        <div>
                            <h3>Compras</h3>
                            <span>{cantidadCompras}</span>
                            <p>Compras realizadas</p>
                        </div>
                    </div>

                    {/* FAVORITOS */}
                    <div className="summary-card favorites">
                        <div>
                            <h3>Favoritos</h3>
                            <span>{cantidadFavoritos}</span>
                            <p>Productos guardados</p>
                        </div>
                    </div>

                    {/* CARRITO */}
                    <div className="summary-card cart">
                        <div>
                            <h3>Carrito</h3>
                            <span>{cantidadCarrito}</span>
                            <p>Productos pendientes</p>
                        </div>
                    </div>

                </div>

            </section>

            {/* CAMBIAR CONTRASEÑA */}
            <section className="profile-card password-card">

                <div className="profile-card-header">

                    <div>
                        <h2>Cambiar contraseña</h2>

                        <p>
                            Mantén tu cuenta segura actualizando
                            tu contraseña periódicamente.
                        </p>
                    </div>
                </div>

                <form className="profile-form">

                    <div className="profile-group">
                        <label>Contraseña actual</label>

                        <input
                            type="password"
                            name="passwordActual"
                            placeholder="Ingrese su contraseña actual"
                            required
                        />
                    </div>

                    <div className="profile-group">
                        <label>Nueva contraseña</label>

                        <input
                            type="password"
                            name="passwordNueva"
                            placeholder="Ingrese su nueva contraseña"
                            required
                        />
                    </div>

                    <div className="profile-group">
                        <label>Confirmar nueva contraseña</label>

                        <input
                            type="password"
                            name="passwordConfirmar"
                            placeholder="Confirme su nueva contraseña"
                            required
                        />
                    </div>

                    <div className="profile-actions">
                        <button
                            type="button"
                            className="profile-btn primary"
                        >
                            Cambiar contraseña
                        </button>
                    </div>

                </form>

            </section>

            {/* REGRESAR */}
            <div className="profile-footer">
                <a href="/" className="profile-btn back">
                    ← Ir al Inicio
                </a>
            </div>

        </div>
    );
}
