import { useEffect, useState } from "react";
import "./History.css";
import { obtenerHistorialCompras } from "../../services/purchases.service";
import BotonBack from '../../components/BotonBack/BotonBack';

interface ProductoCompra {
    detalle_venta_id: number;
    producto_nombre: string;
    precio_unitario: string;
    cantidad: number;
    subtotal: string;
}

interface Compra {
    venta_id: number;
    venta_fecha: string;
    venta_estado: string;
    venta_total: string;
    productos: ProductoCompra[];
}

export default function History() {
    const [compras, setCompras] = useState<Compra[]>([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");
    const [buscar, setBuscar] = useState("");

    useEffect(() => {
        const cargarHistorial = async () => {
            try {
                setCargando(true);
                setError("");

                const historial = await obtenerHistorialCompras();
                setCompras(historial);
            } catch (error) {
                console.error("Error al cargar el historial:", error);
                setError("No se pudo cargar el historial de compras.");
            } finally {
                setCargando(false);
            }
        };

        cargarHistorial();
    }, []);

    const comprasFiltradas = compras.filter((compra) => {
        const texto = buscar.toLowerCase();

        return (
            String(compra.venta_id).includes(texto) ||
            compra.venta_estado.toLowerCase().includes(texto) ||
            compra.productos.some((producto) =>
                producto.producto_nombre.toLowerCase().includes(texto)
            )
        );
    });

    const obtenerEstado = (estado: string) => {
        switch (estado) {
            case "PEN":
                return "Pendiente";
            case "PAG":
                return "Pagada";
            case "CAN":
                return "Cancelada";
            case "ENT":
                return "Entregada";
            default:
                return estado;
        }
    };

    return (
        <section className="history-container">

            <h1>Historial de Compras</h1>

            <hr />

            {cargando ? (
                <div className="history-empty">
                    Cargando historial de compras...
                </div>
            ) : error ? (
                <div className="history-empty">
                    {error}
                </div>
            ) : compras.length === 0 ? (
                <div className="history-empty">
                    No existen compras registradas.
                </div>
            ) : (
                <>
                    <div className="history-search">
                        <label htmlFor="buscarHistorial">
                            Buscar
                        </label>

                        <input
                            type="text"
                            id="buscarHistorial"
                            placeholder="Buscar compra..."
                            autoComplete="off"
                            value={buscar}
                            onChange={(e) => setBuscar(e.target.value)}
                        />
                    </div>

                    <hr />

                    {comprasFiltradas.length === 0 ? (
                        <div className="history-empty">
                            No se encontraron compras.
                        </div>
                    ) : (
                        comprasFiltradas.map((compra) => (
                            <div
                                className="history-card historial-item"
                                key={compra.venta_id}
                            >
                                <div className="history-card-header">

                                    <div>
                                        <strong>
                                            Compra #{compra.venta_id}
                                        </strong>

                                        <p>
                                            Fecha: {new Date(
                                                compra.venta_fecha
                                            ).toLocaleDateString("es-HN")}
                                        </p>

                                        <p>
                                            Estado:
                                            <span
                                                className={`history-status ${["PAG", "ENT"].includes(compra.venta_estado)
                                                    ? "approved"
                                                    : "pending"
                                                    }`}
                                            >
                                                {obtenerEstado(compra.venta_estado)}
                                            </span>
                                        </p>
                                    </div>

                                    <h3>
                                        Total: L {Number(compra.venta_total).toFixed(2)}
                                    </h3>

                                </div>

                                <div className="history-card-body">

                                    <h3>Productos adquiridos</h3>

                                    <div className="history-table-container">

                                        <table className="history-table">

                                            <thead>
                                                <tr>
                                                    <th>Producto</th>
                                                    <th>Precio</th>
                                                    <th>Cantidad</th>
                                                    <th>Subtotal</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {compra.productos.map((producto) => (
                                                    <tr key={producto.detalle_venta_id}>
                                                        <td>
                                                            {producto.producto_nombre}
                                                        </td>

                                                        <td>
                                                            L {Number(producto.precio_unitario).toFixed(2)}
                                                        </td>

                                                        <td>
                                                            {producto.cantidad}
                                                        </td>

                                                        <td>
                                                            L {Number(producto.subtotal).toFixed(2)}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>

                                        </table>

                                    </div>

                                </div>

                            </div>
                        ))
                    )}
                </>
            )}

            <div>
                <br />
                <hr />
                <br />
                <BotonBack />
            </div>

        </section>
    );
}