import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import {
  Carrito,
  CarritoDetalle,
  deleteDetalle,
  getCarritoActivoPorUsuario,
  getDetallesPorCarrito,
  updateCantidadDetalle,
} from "./carrito.service";
import "./Cart.css";

const money = (value: number) =>
  `L ${value.toLocaleString("es-HN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const number = (value: string | number | null | undefined) =>
  Number(value ?? 0) || 0;

const getErrorMessage = (error: unknown, fallback: string) => {
  const err = error as {
    response?: { data?: { message?: { value?: string } | string; error?: { message?: { value?: string } } } };
    message?: string;
  };
  const message = err.response?.data?.message;
  return (
    (typeof message === "string" ? message : message?.value) ||
    err.response?.data?.error?.message?.value ||
    err.message ||
    fallback
  );
};

export default function Cart() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const usercod = Number(user?.id ?? 0);

  const [carrito, setCarrito] = useState<Carrito | null>(null);
  const [detalles, setDetalles] = useState<CarritoDetalle[]>([]);
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const cargarCarrito = useCallback(async () => {
    if (authLoading) return;
    if (!isAuthenticated || !usercod) {
      setCarrito(null);
      setDetalles([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const activo = await getCarritoActivoPorUsuario(usercod);
      setCarrito(activo);
      if (!activo) {
        setDetalles([]);
        return;
      }
      const lineas = await getDetallesPorCarrito(activo.carrito_id);
      setDetalles(lineas);
    } catch (err) {
      setError(getErrorMessage(err, "No pudimos cargar tu carrito. Intenta nuevamente."));
    } finally {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, usercod]);

  useEffect(() => {
    void cargarCarrito();
  }, [cargarCarrito]);

  const subtotal = useMemo(
    () => detalles.reduce((sum, item) => sum + number(item.precio_unitario) * Number(item.cantidad), 0),
    [detalles],
  );
  const descuento = useMemo(
    () => detalles.reduce((sum, item) => sum + number(item.descuento), 0),
    [detalles],
  );
  const unidades = useMemo(
    () => detalles.reduce((sum, item) => sum + Number(item.cantidad), 0),
    [detalles],
  );

  const cambiarCantidad = async (detalle: CarritoDetalle, cantidad: number) => {
    if (!Number.isInteger(cantidad) || cantidad < 1) return;
    setGuardando(true);
    setError("");
    try {
      const actualizado = await updateCantidadDetalle(detalle.detalle_id, cantidad);
      setDetalles((actuales) =>
        actuales.map((item) =>
          item.detalle_id === actualizado.detalle_id ? { ...item, ...actualizado } : item,
        ),
      );
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo actualizar la cantidad."));
      await cargarCarrito();
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async (detalleId: number) => {
    setGuardando(true);
    setError("");
    try {
      await deleteDetalle(detalleId);
      setDetalles((actuales) => actuales.filter((item) => item.detalle_id !== detalleId));
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo eliminar el producto."));
    } finally {
      setGuardando(false);
    }
  };

  const vaciarCarrito = async () => {
    if (guardando || detalles.length === 0) return;

    setGuardando(true);
    setError("");

    try {
      await Promise.all(
        detalles.map((item) => deleteDetalle(item.detalle_id))
      );

      setDetalles([]);
    } catch (err) {
      setError(getErrorMessage(err, "No se pudo vaciar el carrito."));
      await cargarCarrito();
    } finally {
      setGuardando(false);
    }
  };

  if (authLoading || loading) {
    return (
      <main className="ax-cart-page">
        <section className="ax-cart-loading">
          <span className="ax-cart-spinner" />
          <h1>Estamos preparando tu carrito</h1>
          <p>Consultando los productos de tu cuenta...</p>
        </section>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="ax-cart-page">
        <section className="ax-cart-empty">
          <div className="ax-cart-empty-icon">♧</div>
          <span className="ax-cart-eyebrow">TU CARRITO AXÚME</span>
          <h1>Inicia sesión para continuar</h1>
          <p>Accede a tu cuenta para consultar y guardar los productos que deseas comprar.</p>
          <Link className="ax-cart-primary" to="/login">Iniciar sesión</Link>
        </section>
      </main>
    );
  }

  const estaVacio = !carrito || detalles.length === 0;

  return (
    <main className="ax-cart-page">
      <div className="ax-cart-container">
        <header className="ax-cart-heading">
          <div>
            <span className="ax-cart-eyebrow">TU COMPRA, A TU MANERA</span>
            <h1>Mi carrito</h1>
            <p>Revisa tus productos y ajusta las cantidades antes de continuar.</p>
          </div>
          <Link to="/catalog" className="ax-cart-continue">
            Seguir comprando
          </Link>
        </header>

        {error && <div className="ax-cart-alert" role="alert">{error}</div>}

        {estaVacio ? (
          <section className="ax-cart-empty">
            <div className="ax-cart-empty-icon">🧺</div>
            <span className="ax-cart-eyebrow">AÚN NO HAY PRODUCTOS</span>
            <h2>Tu carrito está vacío</h2>
            <p>Explora nuestro catálogo y agrega los productos que te gustaría recibir.</p>
            <Link className="ax-cart-primary" to="/catalog">Explorar catálogo <span>→</span></Link>
          </section>
        ) : (
          <div className="ax-cart-layout">
            <section className="ax-cart-products">
              <div className="ax-cart-products-heading">
                <div>
                  <h2>Productos seleccionados</h2>
                  <p>
                    {unidades} {unidades === 1 ? "unidad" : "unidades"} en tu carrito
                  </p>
                </div>

                <button
                  type="button"
                  className="ax-cart-clear"
                  disabled={guardando || detalles.length === 0}
                  onClick={() => void vaciarCarrito()}
                >
                  Vaciar carrito
                </button>
              </div>

              <div className="ax-cart-table-head">
                <span>PRODUCTO</span><span>PRECIO</span><span>CANTIDAD</span><span>SUBTOTAL</span><span />
              </div>

              {detalles.map((item) => {
                const precio = number(item.precio_unitario);
                const totalLinea = number(item.subtotal);
                return (
                  <article className="ax-cart-item" key={item.detalle_id}>
                    <div className="ax-cart-product-info">
                      <div className="ax-cart-product-mark">LA</div>
                      <div><strong>{item.producto?.producto_nombre ?? `Producto #${item.producto_id}`}</strong>
                        <small>{item.producto?.producto_sku ? `SKU: ${item.producto.producto_sku}` : "Producto artesanal Axúme"}</small>
                      </div>
                    </div>
                    <span className="ax-cart-price">{money(precio)}</span>
                    <div className="ax-cart-quantity">
                      <button type="button" aria-label="Disminuir cantidad" disabled={guardando || item.cantidad <= 1} onClick={() => void cambiarCantidad(item, Number(item.cantidad) - 1)}>−</button>
                      <span>{item.cantidad}</span>
                      <button type="button" aria-label="Aumentar cantidad" disabled={guardando} onClick={() => void cambiarCantidad(item, Number(item.cantidad) + 1)}>+</button>
                    </div>
                    <strong className="ax-cart-line-total">{money(totalLinea)}</strong>
                    <button type="button" className="ax-cart-remove" disabled={guardando} onClick={() => void eliminar(item.detalle_id)}>Eliminar</button>
                  </article>
                );
              })}

              <div className="ax-cart-bottom-link"><Link to="/catalog">＋ Agregar más productos</Link></div>
            </section>

            <aside className="ax-cart-summary">
              <span className="ax-cart-eyebrow">RESUMEN DE COMPRA</span>
              <h2>Tu pedido</h2>
              <div className="ax-cart-summary-row"><span>Productos</span><strong>{unidades}</strong></div>
              <div className="ax-cart-summary-row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
              {descuento > 0 && <div className="ax-cart-summary-row ax-cart-discount"><span>Descuentos</span><strong>− {money(descuento)}</strong></div>}
              <div className="ax-cart-summary-note">Los impuestos y el total definitivo se calcularán al confirmar tu pedido.</div>
              <div className="ax-cart-summary-total"><span>Subtotal actual</span><strong>{money(subtotal - descuento)}</strong></div>
              <button type="button" className="ax-cart-primary ax-cart-checkout" disabled={guardando || detalles.length === 0} onClick={() => navigate("/checkout")}>Realizar checkout <span>→</span></button>
              <div className="ax-cart-trust">✓ Compra vinculada a tu cuenta y al inventario disponible.</div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
