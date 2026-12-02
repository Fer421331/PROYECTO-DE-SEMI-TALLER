import { useEffect, useMemo, useRef, useState, FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { PayPalScriptProvider, PayPalButtons } from "@paypal/react-paypal-js";
import {
  Carrito,
  CarritoDetalle,
  DireccionUsuario,
  MetodoPago,
  PAYPAL_METODO_ID,
  checkoutCarrito,
  deleteDetalle,
  getCarritoActivoPorUsuario,
  getDetallesPorCarrito,
  getDireccionesPorUsuario,
  getMetodosPago,
  updateCantidadDetalle,
} from "./carrito.service";
import "./Cart.css";
import useAuth from "../../hooks/useAuth";

const PAYPAL_CLIENT_ID =
  "BAAyGhmdRJbFwxjf444NU5YH7-lKKM7CbsO4nf3l1J9cLYhXs8V4rEX9z_pBQuCPh26loM4r1fpYhs7Dvk";
const HNL_USD_RATE = 24.7;

export default function CartCheckout() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const usercod = Number(user?.id ?? 0);

  const [carrito, setCarrito] = useState<Carrito | null>(null);
  const [detalles, setDetalles] = useState<CarritoDetalle[]>([]);
  const [metodosPago, setMetodosPago] = useState<MetodoPago[]>([]);
  const [direcciones, setDirecciones] = useState<DireccionUsuario[]>([]);

  const [metodoPagoId, setMetodoPagoId] = useState<number | "">("");
  const [direccionId, setDireccionId] = useState<number | "">("");
  const [observaciones, setObservaciones] = useState("");

  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const numero = (v: string | number): number => Number(v) || 0;

  const esPaypal = metodoPagoId === PAYPAL_METODO_ID;

  const total = useMemo(
    () => detalles.reduce((acc, d) => acc + numero(d.subtotal), 0),
    [detalles],
  );

  // PayPal no soporta HNL: se cobra en USD
  const totalUsd = useMemo(() => (total / HNL_USD_RATE).toFixed(2), [total]);

  const formListo =
    !loading &&
    !!carrito &&
    detalles.length > 0 &&
    !!direccionId &&
    !!metodoPagoId;

  // Ref con los datos más recientes para los callbacks de PayPal
  // (evita closures obsoletos dentro de los botones)
  const datosRef = useRef({
    usercod,
    direccionId,
    metodoPagoId,
    observaciones,
    totalUsd,
  });
  datosRef.current = {
    usercod,
    direccionId,
    metodoPagoId,
    observaciones,
    totalUsd,
  };

  const cargar = async () => {
    if (!isAuthenticated || !usercod) {
      setLoading(false);
      setError("Debes iniciar sesión para ver tu carrito.");
      return;
    }

    setLoading(true);

    try {
      // 1) Carrito activo
      const c = await getCarritoActivoPorUsuario(usercod);
      setCarrito(c);
      if (c) {
        const ds = await getDetallesPorCarrito(c.carrito_id);
        setDetalles(ds);
      } else {
        setDetalles([]);
      }

      // 2) Métodos de pago
      const mps = await getMetodosPago();
      setMetodosPago(mps);
      if (mps.length > 0) {
        setMetodoPagoId((prev) => (prev === "" ? mps[0].metodo_pago_id : prev));
      }

      // 3) Direcciones reales del usuario
      const dirs = await getDireccionesPorUsuario(usercod);
      setDirecciones(dirs);
      if (dirs.length > 0) {
        setDireccionId((prev) => {
          if (prev !== "") return prev;
          const predeterminada = dirs.find((d) => d.direccion_predeterminada);
          return predeterminada
            ? predeterminada.direccion_id
            : dirs[0].direccion_id;
        });
      } else {
        setDireccionId("");
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Error al cargar el carrito",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usercod, isAuthenticated]);

  const handleCantidad = async (detalle: CarritoDetalle, nueva: number) => {
    if (!Number.isInteger(nueva) || nueva < 1) {
      setError("La cantidad debe ser un entero mayor o igual a 1.");
      return;
    }
    setError("");
    setSuccess("");
    setGuardando(true);
    try {
      const actualizado = await updateCantidadDetalle(
        detalle.detalle_id,
        nueva,
      );
      setDetalles((prev) =>
        prev.map((d) =>
          d.detalle_id === actualizado.detalle_id
            ? { ...d, ...actualizado }
            : d,
        ),
      );
      setSuccess("Cantidad actualizada correctamente.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Error al actualizar la cantidad",
      );
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (detalle_id: number) => {
    if (!window.confirm("¿Eliminar este producto del carrito?")) return;
    setError("");
    setSuccess("");
    setGuardando(true);
    try {
      await deleteDetalle(detalle_id);
      setDetalles((prev) => prev.filter((d) => d.detalle_id !== detalle_id));
      setSuccess("Producto eliminado del carrito.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Error al eliminar el producto",
      );
    } finally {
      setGuardando(false);
    }
  };

  // Checkout normal (Efectivo, Transferencia, etc.). PayPal NO pasa por aquí.
  const handleCheckout = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (esPaypal) {
      setError("Para pagar con PayPal usa el botón de PayPal.");
      return;
    }
    if (!isAuthenticated || !usercod) {
      setError("Debes iniciar sesión para finalizar la compra.");
      return;
    }
    if (!carrito) {
      setError("No tienes un carrito activo.");
      return;
    }
    if (detalles.length === 0) {
      setError("El carrito está vacío.");
      return;
    }
    if (!direccionId) {
      setError(
        direcciones.length === 0
          ? "No tienes direcciones registradas. Agrega una para continuar."
          : "Selecciona una dirección de envío.",
      );
      return;
    }
    if (!metodoPagoId) {
      setError("Selecciona un método de pago.");
      return;
    }

    setGuardando(true);
    try {
      const { correoEnviado } = await checkoutCarrito({
        usercod,
        direccion_id: Number(direccionId),
        metodo_pago_id: Number(metodoPagoId),
        venta_observaciones: observaciones.trim() || undefined,
      });
      setSuccess(
        correoEnviado
          ? "Compra realizada correctamente. Se envió el comprobante por correo."
          : "Compra realizada correctamente.",
      );
      setObservaciones("");
      await cargar();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Error al procesar la compra",
      );
    } finally {
      setGuardando(false);
    }
  };

  // ------------------ PAYPAL ------------------

  // Se ejecuta cuando el usuario aprobó el pago en PayPal y ya se capturó
  const finalizarCompraPaypal = async (paypalOrderId: string) => {
    const d = datosRef.current;

    // Guardamos el id de PayPal dentro de las observaciones (máx. 500 chars)
    const refPaypal = `[PayPal: ${paypalOrderId}]`;
    const obs = `${d.observaciones.trim()} ${refPaypal}`.trim().slice(-500);

    try {
      const { correoEnviado } = await checkoutCarrito({
        usercod: d.usercod,
        direccion_id: Number(d.direccionId),
        metodo_pago_id: Number(d.metodoPagoId),
        venta_observaciones: obs,
      });
      setSuccess(
        correoEnviado
          ? "¡Pago completado con PayPal! Se envió el comprobante por correo."
          : "¡Pago completado con PayPal! Gracias por tu compra.",
      );
      setObservaciones("");
      await cargar();
    } catch (err: unknown) {
      // El cobro YA se hizo; avisamos con el id para poder reclamarlo
      setSuccess("");
      setError(
        `Tu pago en PayPal fue exitoso (orden ${paypalOrderId}) pero no se pudo registrar la venta: ${
          err instanceof Error ? err.message : "error desconocido"
        }. Contáctanos con ese número de orden.`,
      );
    }
  };

  const textoBoton = guardando ? "PROCESANDO..." : "REALIZAR CHECKOUT";

  // ------------------ RENDER ------------------

  if (!isAuthenticated) {
    return (
      <div className="categories-page">
        <main className="categories-main">
          <div className="categories-container">
            <div className="categories-title">
              <h2>Carrito y Checkout</h2>
              <p>
                Inicia sesión para revisar tu carrito y finalizar tu compra.
              </p>
            </div>
            <div className="categories-card">
              <p className="empty-state">
                Necesitas iniciar sesión para acceder a tu carrito.
              </p>
              <div className="form-buttons">
                <button
                  type="button"
                  className="category-button"
                  onClick={() => navigate("/login")}
                >
                  IR AL LOGIN
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="categories-page">
      <main className="categories-main">
        <div className="categories-container">
          <div className="categories-title">
            <h2>Carrito y Checkout</h2>
            <p>Revisa tu carrito, ajusta cantidades y finaliza tu compra.</p>
          </div>

          {error && (
            <div className="message error-message" role="alert">
              <span aria-hidden="true">!</span>
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="message success-message" role="status">
              <span aria-hidden="true">✓</span>
              <span>{success}</span>
            </div>
          )}

          <div className="categories-layout">
            {/* CHECKOUT */}
            <section className="categories-card">
              <div className="card-title">
                <h3>Finalizar compra</h3>
                <p>Elige tu dirección, método de pago y confirma el pedido.</p>
              </div>

              <form onSubmit={handleCheckout} className="category-form">
                <div className="form-group">
                  <label htmlFor="direccion_id">Dirección de envío *</label>
                  <select
                    id="direccion_id"
                    value={direccionId}
                    onChange={(e) =>
                      setDireccionId(
                        e.target.value === "" ? "" : Number(e.target.value),
                      )
                    }
                    disabled={
                      guardando || loading || !carrito || detalles.length === 0
                    }
                  >
                    <option value="">Seleccione una dirección</option>
                    {direcciones.map((d) => (
                      <option key={d.direccion_id} value={d.direccion_id}>
                        {d.direccion_alias} — {d.direccion_ciudad}
                        {d.direccion_predeterminada ? " (Predeterminada)" : ""}
                      </option>
                    ))}
                  </select>
                  {!loading && direcciones.length === 0 && (
                    <span className="char-count" style={{ color: "#b71c1c" }}>
                      No tienes direcciones registradas.
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="metodo_pago">Método de pago *</label>
                  <select
                    id="metodo_pago"
                    value={metodoPagoId}
                    onChange={(e) =>
                      setMetodoPagoId(
                        e.target.value === "" ? "" : Number(e.target.value),
                      )
                    }
                    disabled={
                      guardando || loading || !carrito || detalles.length === 0
                    }
                  >
                    <option value="">Seleccione un método</option>
                    {metodosPago.map((m) => (
                      <option key={m.metodo_pago_id} value={m.metodo_pago_id}>
                        {m.metodo_nombre}
                      </option>
                    ))}
                  </select>
                  {esPaypal && (
                    <span className="char-count">
                      Se cobrará en USD: ${totalUsd} (tasa L {HNL_USD_RATE} por
                      USD).
                    </span>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="observaciones">Observaciones</label>
                  <textarea
                    id="observaciones"
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    placeholder="Instrucciones especiales (opcional)..."
                    maxLength={450}
                    rows={3}
                    disabled={guardando}
                  />
                  <span className="char-count">{observaciones.length}/450</span>
                </div>

                <div className="form-group">
                  <label>Total</label>
                  <input
                    type="text"
                    readOnly
                    value={`L ${total.toFixed(2)}`}
                    aria-live="polite"
                  />
                </div>

                <div className="form-buttons">
                  {esPaypal ? (
                    <div style={{ width: "100%" }}>
                      {!formListo && (
                        <span className="char-count">
                          Completa la dirección y revisa tu carrito para pagar.
                        </span>
                      )}
                      <PayPalScriptProvider
                        options={{
                          clientId: PAYPAL_CLIENT_ID,
                          currency: "USD",
                          intent: "capture",
                        }}
                      >
                        <PayPalButtons
                          style={{ layout: "vertical", label: "pay" }}
                          disabled={!formListo || guardando}
                          // Re-crea los botones cuando cambia algo relevante
                          forceReRender={[totalUsd, direccionId, formListo]}
                          onClick={(_data, actions) => {
                            setError("");
                            setSuccess("");
                            if (!datosRef.current.direccionId) {
                              setError("Selecciona una dirección de envío.");
                              return actions.reject();
                            }
                            if (Number(datosRef.current.totalUsd) <= 0) {
                              setError("El total debe ser mayor a 0.");
                              return actions.reject();
                            }
                            return actions.resolve();
                          }}
                          createOrder={(_data, actions) =>
                            actions.order.create({
                              intent: "CAPTURE",
                              purchase_units: [
                                {
                                  description: "Compra en tienda",
                                  amount: {
                                    currency_code: "USD",
                                    value: datosRef.current.totalUsd,
                                  },
                                },
                              ],
                            })
                          }
                          onApprove={async (_data, actions) => {
                            if (!actions.order) return;
                            setGuardando(true);
                            setSuccess("Confirmando tu pago con PayPal...");
                            try {
                              const captura = await actions.order.capture();
                              if (captura.status !== "COMPLETED") {
                                throw new Error(
                                  "El pago no pudo completarse o fue rechazado.",
                                );
                              }
                              await finalizarCompraPaypal(captura.id as string);
                            } catch (err: unknown) {
                              setSuccess("");
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : "Error al confirmar el pago con PayPal",
                              );
                            } finally {
                              setGuardando(false);
                            }
                          }}
                          onCancel={() =>
                            setError(
                              "Cancelaste el pago en PayPal. Tu carrito sigue intacto.",
                            )
                          }
                          onError={() =>
                            setError(
                              "Ocurrió un error con PayPal. Intenta de nuevo.",
                            )
                          }
                        />
                      </PayPalScriptProvider>
                    </div>
                  ) : (
                    <button
                      type="submit"
                      className="category-button"
                      disabled={
                        guardando ||
                        loading ||
                        !carrito ||
                        detalles.length === 0 ||
                        !direccionId ||
                        !metodoPagoId
                      }
                    >
                      {textoBoton}
                    </button>
                  )}
                </div>
              </form>
            </section>

            {/* DETALLES */}
            <section className="categories-card table-card">
              <div className="card-title">
                <h3>Productos en el carrito</h3>
                <p>Ajusta cantidades o elimina productos antes de pagar.</p>
              </div>

              {loading ? (
                <p className="empty-state">Cargando carrito...</p>
              ) : !carrito ? (
                <p className="empty-state">No tienes un carrito activo.</p>
              ) : detalles.length === 0 ? (
                <p className="empty-state">Tu carrito está vacío.</p>
              ) : (
                <div className="table-responsive">
                  <table className="categories-table">
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th>Precio</th>
                        <th>Cantidad</th>
                        <th>Subtotal</th>
                        <th>Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detalles.map((d) => (
                        <tr key={d.detalle_id}>
                          <td className="cell-name">
                            {d.producto?.producto_nombre ??
                              `Producto #${d.producto_id}`}
                            {d.producto?.producto_sku && (
                              <div
                                style={{
                                  fontSize: 11,
                                  color: "var(--axume-muted)",
                                  fontWeight: 500,
                                }}
                              >
                                SKU: {d.producto.producto_sku}
                              </div>
                            )}
                          </td>
                          <td>L {numero(d.precio_unitario).toFixed(2)}</td>
                          <td>
                            <input
                              type="number"
                              min={1}
                              step={1}
                              value={d.cantidad}
                              disabled={guardando}
                              onChange={(e) =>
                                handleCantidad(d, Number(e.target.value))
                              }
                              style={{
                                width: 80,
                                padding: "6px 10px",
                                borderRadius: 8,
                                border: "1px solid var(--axume-border)",
                              }}
                              aria-label={`Cantidad de ${d.producto?.producto_nombre ?? d.producto_id}`}
                            />
                          </td>
                          <td>L {numero(d.subtotal).toFixed(2)}</td>
                          <td>
                            <div className="action-buttons">
                              <button
                                type="button"
                                onClick={() => handleEliminar(d.detalle_id)}
                                className="btn-delete"
                                disabled={guardando}
                              >
                                Eliminar
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
