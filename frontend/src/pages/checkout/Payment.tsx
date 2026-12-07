
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  PayPalButtons,
  PayPalScriptProvider,
} from "@paypal/react-paypal-js";
import useAuth from "../../hooks/useAuth";
import {
  CheckoutPayload,
  MetodoPago,
  PAYPAL_HNL_USD_RATE,
  VentaCheckout,
  checkoutCarrito,
  getMetodosPago,
} from "../cart/carrito.service";
import type { CheckoutPreview } from "./Checkout";
import "./Payment.css";

const PAYPAL_CLIENT_ID =
  "BAAyGhmdRJbFwxjf444NU5YH7-lKKM7CbsO4nf3l1J9cLYhXs8V4rEX9z_pBQuCPh26loM4r1fpYhs7Dvk";

type TipoPago = "efectivo" | "contraentrega" | "paypal";

const money = (n: number) =>
  `L ${n.toLocaleString("es-HN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const num = (v: string | number | undefined) =>
  Number(v ?? 0) || 0;

function readPreview(): CheckoutPreview | null {
  try {
    const raw = sessionStorage.getItem("axume_checkout_preview");
    return raw ? (JSON.parse(raw) as CheckoutPreview) : null;
  } catch {
    return null;
  }
}

function errorText(error: unknown) {
  const e = error as {
    response?: {
      data?: {
        message?: { value?: string } | string;
        errors?: Array<{ msg?: string }>;
      };
    };
    message?: string;
  };

  const m = e.response?.data?.message;

  return (
    (typeof m === "string" ? m : m?.value) ||
    e.response?.data?.errors?.[0]?.msg ||
    e.message ||
    "No se pudo procesar el pedido. Intenta nuevamente."
  );
}

function Payment() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [preview] = useState<CheckoutPreview | null>(readPreview);
  const [metodos, setMetodos] = useState<MetodoPago[]>([]);
  const [metodoId, setMetodoId] = useState<number | "">("");
  const [tipoPago, setTipoPago] = useState<TipoPago>("efectivo");
  const [loading, setLoading] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const usercod = Number(user?.id ?? 0);

  const metodoEfectivo = useMemo(
    () =>
      metodos.find((m) =>
        /efectivo/i.test(m.metodo_nombre),
      ),
    [metodos],
  );

  const metodoPaypal = useMemo(
    () =>
      metodos.find((m) =>
        /paypal/i.test(m.metodo_nombre),
      ),
    [metodos],
  );

  const metodoSeleccionado = useMemo(
    () => metodos.find((m) => m.metodo_pago_id === metodoId),
    [metodos, metodoId],
  );

  const esPaypal = tipoPago === "paypal";

  const totalHnl = num(preview?.totalEstimado);
  const totalUsd = (totalHnl / PAYPAL_HNL_USD_RATE).toFixed(2);

  const cargarMetodos = useCallback(async () => {
    if (authLoading) return;

    if (!isAuthenticated || !usercod) {
      setLoading(false);
      setError("Inicia sesión para seleccionar un método de pago.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await getMetodosPago();

      setMetodos(data);

      const efectivo = data.find((m) =>
        /efectivo/i.test(m.metodo_nombre),
      );

      const paypal = data.find((m) =>
        /paypal/i.test(m.metodo_nombre),
      );

      if (efectivo) {
        setMetodoId(efectivo.metodo_pago_id);
        setTipoPago("efectivo");
      } else if (paypal) {
        setMetodoId(paypal.metodo_pago_id);
        setTipoPago("paypal");
      } else {
        setMetodoId("");
        setError(
          "El servidor no devolvió métodos de efectivo o PayPal activos.",
        );
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, usercod]);

  useEffect(() => {
    void cargarMetodos();
  }, [cargarMetodos]);

  const seleccionarPago = (tipo: TipoPago) => {
    setError("");
    setInfo("");
    setTipoPago(tipo);

    if (tipo === "efectivo" || tipo === "contraentrega") {
      if (metodoEfectivo) {
        setMetodoId(metodoEfectivo.metodo_pago_id);
      }
    } else if (metodoPaypal) {
      setMetodoId(metodoPaypal.metodo_pago_id);
    }
  };

  const guardarResultado = (
    venta: VentaCheckout,
    correoEnviado: boolean,
    tipo: TipoPago,
    paypalOrderId?: string,
  ) => {
    const result = {
      venta,
      correoEnviado,
      paypalOrderId: paypalOrderId ?? null,
      tipoPago: tipo,
      fechaConfirmacion: new Date().toISOString(),
    };

    sessionStorage.setItem(
      "axume_order_result",
      JSON.stringify(result),
    );

    navigate("/checkout/purchase-confirmation", {
      replace: true,
    });
  };

  const payloadCheckout = (): CheckoutPayload => {
    if (!preview) {
      throw new Error(
        "No encontramos los datos del pedido. Regresa al checkout.",
      );
    }

    if (!metodoId) {
      throw new Error("Selecciona un método de pago.");
    }

    return {
      direccion_texto: preview.direccionTexto,
      metodo_pago_id: Number(metodoId),
      venta_observaciones: preview.observaciones || undefined,
    };
  };

  const confirmarPedido = async () => {
    setError("");
    setInfo("");

    if (!preview || !preview.productos?.length) {
      setError(
        "No encontramos un pedido pendiente. Regresa al carrito e inténtalo nuevamente.",
      );
      return;
    }

    if (!metodoSeleccionado || !metodoId) {
      setError("Selecciona un método de pago disponible.");
      return;
    }

    if (esPaypal) {
      setError(
        "Para pagar con PayPal utiliza el botón seguro de PayPal.",
      );
      return;
    }

    setProcesando(true);

    setInfo(
      tipoPago === "contraentrega"
        ? "Estamos registrando tu pedido contra entrega..."
        : "Estamos registrando tu pedido. No cierres esta ventana...",
    );

    try {
      const response = await checkoutCarrito(payloadCheckout());

      if (!response?.venta?.venta_id) {
        throw new Error(
          "El servidor no devolvió una referencia de venta válida.",
        );
      }

      guardarResultado(
        response.venta,
        response.correoEnviado,
        tipoPago,
      );
    } catch (err) {
      setInfo("");

      setError(
        `No se pudo registrar tu pedido. No se confirmó la compra. ${errorText(err)}`,
      );
    } finally {
      setProcesando(false);
    }
  };

  const completarPaypal = async (paypalOrderId: string) => {
    setProcesando(true);
    setError("");
    setInfo(
      "PayPal aprobó el pago. Estamos registrando tu pedido...",
    );

    try {
      const response = await checkoutCarrito({
        ...payloadCheckout(),
        venta_observaciones: [
          preview?.observaciones,
          `Referencia PayPal: ${paypalOrderId}`,
        ]
          .filter(Boolean)
          .join(" | ")
          .slice(0, 500),
      });

      if (!response?.venta?.venta_id) {
        throw new Error(
          "El servidor no devolvió una referencia de venta válida.",
        );
      }

      guardarResultado(
        response.venta,
        response.correoEnviado,
        "paypal",
        paypalOrderId,
      );
    } catch (err) {
      setInfo("");

      setError(
        `PayPal confirmó el cobro, pero el servidor no pudo registrar la venta. Guarda esta referencia de PayPal: ${paypalOrderId}. Contacta al equipo antes de intentar pagar otra vez. Detalle: ${errorText(err)}`,
      );
    } finally {
      setProcesando(false);
    }
  };

  if (authLoading || loading) {
    return (
      <main className="ax-payment-page">
        <div className="ax-payment-loading">
          <span className="ax-cart-spinner" />
          <h1>Preparando métodos de pago</h1>
          <p>Consultando las opciones disponibles...</p>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="ax-payment-page">
        <section className="ax-payment-empty">
          <h1>Inicia sesión para continuar</h1>
          <Link to="/login" className="ax-payment-confirm">
            Iniciar sesión
          </Link>
        </section>
      </main>
    );
  }

  if (!preview || !preview.productos?.length) {
    return (
      <main className="ax-payment-page">
        <section className="ax-payment-empty">
          <h1>No hay un pedido pendiente</h1>
          <p>Regresa al carrito para iniciar una compra.</p>
          <Link to="/cart" className="ax-payment-confirm">
            Volver al carrito
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="ax-payment-page">
     {/* <header className="ax-payment-header">
        <Link to="/" className="ax-payment-brand">
          <span>LA</span>
          <strong>
            Lácteos Axúme
            <small>Calidad que nace de lo natural</small>
          </strong>
        </Link>

        <Link to="/checkout" className="ax-payment-back">
          ← Volver a entrega
        </Link>
      </header>*/}

      <div className="ax-payment-wrap">
        <div className="ax-payment-heading">
          <span>PASO 2 DE 3</span>
          <h1>Elige cómo pagar</h1>
          <p>
            Selecciona uno de los métodos habilitados para tu compra.
          </p>
        </div>

        <div className="ax-checkout-steps">
          <div className="done">
            <b>✓</b>
            <span>Entrega</span>
          </div>
          <i />
          <div className="active">
            <b>2</b>
            <span>Pago</span>
          </div>
          <i />
          <div>
            <b>3</b>
            <span>Confirmación</span>
          </div>
        </div>

        <div className="ax-payment-grid">
          <section className="ax-payment-panel">
            <div className="ax-payment-section-title">
              <span>01</span>
              <div>
                <h2>Métodos disponibles</h2>
                <p>Elige la forma en que deseas pagar tu pedido.</p>
              </div>
            </div>

            {metodoEfectivo && (
              <>
                <label
                  className={`ax-payment-option ${tipoPago === "efectivo" ? "selected" : ""
                    }`}
                >
                  <input
                    type="radio"
                    name="metodo-pago"
                    checked={tipoPago === "efectivo"}
                    onChange={() => seleccionarPago("efectivo")}
                  />

                  <span className="ax-payment-radio" />

                  <span className="ax-payment-option-icon cash">
                    L
                  </span>

                  <span className="ax-payment-option-copy">
                    <strong>Efectivo</strong>
                    <small>
                      Paga en efectivo al momento de recibir tu pedido.
                    </small>
                  </span>

                  <span className="ax-payment-tag">
                    Al recibir
                  </span>
                </label>

                <label
                  className={`ax-payment-option ${tipoPago === "contraentrega" ? "selected" : ""
                    }`}
                >
                  <input
                    type="radio"
                    name="metodo-pago"
                    checked={tipoPago === "contraentrega"}
                    onChange={() =>
                      seleccionarPago("contraentrega")
                    }
                  />

                  <span className="ax-payment-radio" />

                  <span className="ax-payment-option-icon cash">
                    <span>✓</span>
                  </span>

                  <span className="ax-payment-option-copy">
                    <strong>Pago contra entrega</strong>
                    <small>
                      Paga cuando tu pedido llegue a tu domicilio.
                    </small>
                  </span>

                  <span className="ax-payment-tag">
                    Al entregar
                  </span>
                </label>
              </>
            )}

            {metodoPaypal && (
              <label
                className={`ax-payment-option ${tipoPago === "paypal" ? "selected" : ""
                  }`}
              >
                <input
                  type="radio"
                  name="metodo-pago"
                  checked={tipoPago === "paypal"}
                  onChange={() => seleccionarPago("paypal")}
                />

                <span className="ax-payment-radio" />

                <span className="ax-payment-option-icon paypal">
                  P
                </span>

                <span className="ax-payment-option-copy">
                  <strong>PayPal</strong>
                  <small>
                    Realiza tu pago en línea mediante PayPal.
                  </small>
                </span>

                <span className="ax-payment-tag">
                  En línea
                </span>
              </label>
            )}

            {!metodoEfectivo && (
              <div className="ax-payment-note">
                El backend no devolvió un método de efectivo activo.
                No es posible registrar pedidos en efectivo.
              </div>
            )}

            {!metodoPaypal && (
              <div className="ax-payment-note">
                PayPal no está disponible actualmente.
              </div>
            )}

            {error && (
              <div
                className="ax-payment-alert ax-payment-alert-error"
                role="alert"
              >
                {error}
              </div>
            )}

            {info && (
              <div className="ax-payment-alert" role="status">
                {info}
              </div>
            )}

            {esPaypal && metodoPaypal ? (
              <div className="ax-paypal-box">
                <p>
                  El pago se procesará en PayPal Sandbox. Total
                  aproximado: <strong>${totalUsd} USD</strong> (tasa
                  de referencia L {PAYPAL_HNL_USD_RATE} por USD).
                </p>

                <PayPalScriptProvider
                  options={{
                    clientId: PAYPAL_CLIENT_ID,
                    currency: "USD",
                    intent: "capture",
                  }}
                >
                  <PayPalButtons
                    style={{
                      layout: "vertical",
                      label: "pay",
                    }}
                    disabled={procesando || totalHnl <= 0}
                    forceReRender={[totalUsd, metodoId]}
                    createOrder={(_data, actions) =>
                      actions.order.create({
                        intent: "CAPTURE",
                        purchase_units: [
                          {
                            description: "Compra en Lácteos Axúme",
                            amount: {
                              currency_code: "USD",
                              value: totalUsd,
                            },
                          },
                        ],
                      })
                    }
                    onApprove={async (_data, actions) => {
                      if (!actions.order) {
                        setError(
                          "No se pudo iniciar la captura de PayPal.",
                        );
                        return;
                      }

                      setProcesando(true);
                      setInfo("Confirmando el pago en PayPal...");

                      try {
                        const capture = await actions.order.capture();

                        if (capture.status !== "COMPLETED") {
                          throw new Error(
                            "PayPal no confirmó el pago.",
                          );
                        }

                        await completarPaypal(capture.id);
                      } catch (err) {
                        setInfo("");
                        setError(
                          `No se pudo completar el pago de PayPal. ${errorText(err)}`,
                        );
                        setProcesando(false);
                      }
                    }}
                    onCancel={() => {
                      setInfo("");
                      setError(
                        "Cancelaste el pago. Tu carrito permanece guardado.",
                      );
                    }}
                    onError={() => {
                      setInfo("");
                      setError(
                        "PayPal no está disponible en este momento. Intenta nuevamente.",
                      );
                    }}
                  />
                </PayPalScriptProvider>
              </div>
            ) : (
              <button
                type="button"
                className="ax-payment-confirm"
                disabled={
                  procesando ||
                  !metodoSeleccionado ||
                  !metodoEfectivo ||
                  !["efectivo", "contraentrega"].includes(tipoPago)
                }
                onClick={() => void confirmarPedido()}
              >
                {procesando
                  ? "PROCESANDO PEDIDO..."
                  : "CONFIRMAR PEDIDO"}
                <span>→</span>
              </button>
            )}

            {metodos.length === 0 && (
              <button
                type="button"
                className="ax-payment-return"
                onClick={() => void cargarMetodos()}
              >
                Volver a consultar métodos
              </button>
            )}
          </section>

          <aside className="ax-payment-summary">
            <span className="ax-payment-summary-kicker">
              RESUMEN DEL PEDIDO
            </span>

            <h2>Tu compra</h2>

            <div className="ax-payment-summary-line">
              <span>Productos</span>
              <strong>
                {preview.productos.reduce(
                  (sum, p) => sum + p.cantidad,
                  0,
                )}
              </strong>
            </div>

            <div className="ax-payment-summary-line">
              <span>Subtotal</span>
              <strong>{money(preview.subtotal)}</strong>
            </div>

            {preview.descuento > 0 && (
              <div className="ax-payment-summary-line">
                <span>Descuento</span>
                <strong>− {money(preview.descuento)}</strong>
              </div>
            )}

            <div className="ax-payment-summary-line">
              <span>ISV estimado</span>
              <strong>{money(preview.impuestoEstimado)}</strong>
            </div>

            <div className="ax-payment-total">
              <span>Total estimado</span>
              <strong>{money(preview.totalEstimado)}</strong>
            </div>

            <div className="ax-payment-address">
              <b>Enviar a</b>
              <p>
                {preview.direccion.receptor}
                <br />
                {preview.direccion.telefono}
                <br />
                {preview.direccion.ciudad},{" "}
                {preview.direccion.departamento}
                <br />
                {preview.direccion.detalle}
              </p>
            </div>

            <button
              type="button"
              className="ax-payment-return"
              onClick={() => navigate("/checkout")}
            >
              Modificar dirección
            </button>
          </aside>
        </div>
      </div>

      {/*<footer className="ax-payment-footer">
        © 2026 Lácteos Axúme · Hecho con tradición.
      </footer>*/}
    </main>
  );
}

export default Payment;
