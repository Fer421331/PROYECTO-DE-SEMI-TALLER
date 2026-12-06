import { useEffect, useState } from "react";
import "./Profile.css";

import { useAuth } from "../../context/AuthContext";
import { useFavorites } from "../../hooks/useFavorites";

import { cambiarPasswordPerfil } from "../../services/password.service";
import { obtenerHistorialCompras } from "../../services/purchases.service";

import {
    getCarritoActivoPorUsuario,
    getDetallesPorCarrito,
} from "../cart/carrito.service";

import BotonBack from "../../components/BotonBack/BotonBack";

export default function Profile() {

    const { user } = useAuth();

    const { favoritos } = useFavorites();

    const cantidadFavoritos = favoritos.length;

    const [cantidadCarrito, setCantidadCarrito] = useState(0);
    const [cantidadCompras, setCantidadCompras] = useState(0);

    const [passwordActual, setPasswordActual] = useState("");
    const [passwordNueva, setPasswordNueva] = useState("");
    const [passwordConfirmar, setPasswordConfirmar] = useState("");

    const [mensajePassword, setMensajePassword] = useState("");
    const [errorPassword, setErrorPassword] = useState("");
    const [cargandoPassword, setCargandoPassword] = useState(false);

    // Cargar historial de compras
    useEffect(() => {
        const cargarCompras = async () => {
            try {
                const compras = await obtenerHistorialCompras();

                setCantidadCompras(
                    Array.isArray(compras) ? compras.length : 0
                );
            } catch (error) {
                console.error("Error al cargar las compras:", error);
            }
        };

        cargarCompras();
    }, []);

    // Cargar cantidad de productos del carrito
    useEffect(() => {

        const cargarCantidadCarrito = async () => {

            if (!user?.id) {
                setCantidadCarrito(0);
                return;
            }

            try {
                const carrito = await getCarritoActivoPorUsuario(
                    Number(user.id)
                );

                if (!carrito) {
                    setCantidadCarrito(0);
                    return;
                }

                const detalles = await getDetallesPorCarrito(
                    carrito.carrito_id
                );

                const total = detalles.reduce(
                    (suma, detalle) =>
                        suma + Number(detalle.cantidad),
                    0
                );

                setCantidadCarrito(total);

            } catch (error) {
                console.error(
                    "Error al cargar la cantidad del carrito:",
                    error
                );
            }
        };

        cargarCantidadCarrito();

        // Escuchar cambios realizados desde el carrito
        window.addEventListener(
            "carritoActualizado",
            cargarCantidadCarrito
        );

        return () => {
            window.removeEventListener(
                "carritoActualizado",
                cargarCantidadCarrito
            );
        };

    }, [user?.id]);

    // Cambiar contraseña
    const handleCambiarPassword = async (
        e: React.FormEvent<HTMLFormElement>
    ) => {
        e.preventDefault();

        setMensajePassword("");
        setErrorPassword("");

        if (!passwordActual || !passwordNueva || !passwordConfirmar) {
            setErrorPassword("Todos los campos son obligatorios.");
            return;
        }

        if (passwordNueva.length < 8 || passwordNueva.length > 72) {
            setErrorPassword(
                "La nueva contraseña debe tener entre 8 y 72 caracteres."
            );
            return;
        }

        if (!/[A-Za-z]/.test(passwordNueva) || !/\d/.test(passwordNueva)) {
            setErrorPassword(
                "La nueva contraseña debe contener al menos una letra y un número."
            );
            return;
        }

        if (passwordNueva !== passwordConfirmar) {
            setErrorPassword(
                "La nueva contraseña y su confirmación no coinciden."
            );
            return;
        }

        if (passwordActual === passwordNueva) {
            setErrorPassword(
                "La nueva contraseña debe ser diferente a la actual."
            );
            return;
        }

        try {
            setCargandoPassword(true);

            const respuesta = await cambiarPasswordPerfil(
                passwordActual,
                passwordNueva,
                passwordConfirmar
            );

            setMensajePassword(
                respuesta.message || "Contraseña actualizada correctamente."
            );

            setPasswordActual("");
            setPasswordNueva("");
            setPasswordConfirmar("");

        } catch (error: any) {
            console.error("Error al cambiar la contraseña:", error);

            const mensaje =
                error.response?.data?.message ||
                error.response?.data?.success?.message?.value ||
                "No se pudo cambiar la contraseña. Inténtalo nuevamente.";

            setErrorPassword(
                mensaje.toLowerCase().includes("contraseña actual")
                    ? "La contraseña actual es incorrecta."
                    : mensaje
            );

        } finally {
            setCargandoPassword(false);
        }
    };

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

                    <div className="summary-card purchases">
                        <div>
                            <h3>Compras</h3>
                            <span>{cantidadCompras}</span>
                            <p>Compras realizadas</p>
                        </div>
                    </div>

                    <div className="summary-card favorites">
                        <div>
                            <h3>Favoritos</h3>
                            <span>{cantidadFavoritos}</span>
                            <p>Productos guardados</p>
                        </div>
                    </div>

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
                            Mantén tu cuenta segura actualizando tu contraseña
                            periódicamente.
                        </p>
                    </div>
                </div>

                <form
                    className="profile-form"
                    onSubmit={handleCambiarPassword}
                >

                    <div className="profile-group">
                        <label>Contraseña actual</label>

                        <input
                            type="password"
                            name="passwordActual"
                            placeholder="Ingrese su contraseña actual"
                            value={passwordActual}
                            onChange={(e) => setPasswordActual(e.target.value)}
                            autoComplete="current-password"
                            required
                        />
                    </div>

                    <div className="profile-group">
                        <label>Nueva contraseña</label>

                        <input
                            type="password"
                            name="passwordNueva"
                            placeholder="Ingrese su nueva contraseña"
                            value={passwordNueva}
                            onChange={(e) => setPasswordNueva(e.target.value)}
                            autoComplete="new-password"
                            required
                        />
                    </div>

                    <div className="profile-group">
                        <label>Confirmar nueva contraseña</label>

                        <input
                            type="password"
                            name="passwordConfirmar"
                            placeholder="Confirme su nueva contraseña"
                            value={passwordConfirmar}
                            onChange={(e) =>
                                setPasswordConfirmar(e.target.value)
                            }
                            autoComplete="new-password"
                            required
                        />
                    </div>

                    {mensajePassword && (
                        <p className="password-success">
                            {mensajePassword}
                        </p>
                    )}

                    {errorPassword && (
                        <p className="password-error">
                            {errorPassword}
                        </p>
                    )}

                    <div className="profile-actions">

                        <button
                            type="submit"
                            className="profile-btn primary"
                            disabled={cargandoPassword}
                        >
                            {cargandoPassword
                                ? "Actualizando..."
                                : "Cambiar contraseña"}
                        </button>

                    </div>

                </form>
            </section>

            <div>
                <br />
                <hr />
                <br />
                <BotonBack />
            </div>

        </div>
    );
}