import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { CarritoDetalle, getCarritoActivoPorUsuario, getDetallesPorCarrito } from "../cart/carrito.service";
import "./Checkout.css";

type Direccion = {
  receptor: string;
  telefono: string;
  departamento: string;
  ciudad: string;
  detalle: string;
  referencia: string;
};
export type CheckoutPreview = {
  usercod: number;
  carritoId: number;
  direccion: Direccion;
  direccionTexto: string;
  productos: Array<{ id: number; nombre: string; sku: string; precio: number; cantidad: number; descuento: number; subtotal: number }>;
  subtotal: number;
  descuento: number;
  impuestoEstimado: number;
  totalEstimado: number;
  observaciones: string;
};
const initialDireccion: Direccion = { receptor: "", telefono: "", departamento: "", ciudad: "", detalle: "", referencia: "" };
const money = (n: number) => `L ${n.toLocaleString("es-HN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const num = (v: string | number | null | undefined) => Number(v ?? 0) || 0;
const TAX_RATE_ESTIMATED = 0.15;

function Checkout() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const usercod = Number(user?.id ?? 0);
  const [detalles, setDetalles] = useState<CarritoDetalle[]>([]);
  const [carritoId, setCarritoId] = useState(0);
  const [direccion, setDireccion] = useState<Direccion>(initialDireccion);
  const [observaciones, setObservaciones] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    if (authLoading) return;
    if (!isAuthenticated || !usercod) {
      setLoading(false);
      setError("Inicia sesión para continuar con tu compra.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const carrito = await getCarritoActivoPorUsuario(usercod);
      if (!carrito) {
        setCarritoId(0);
        setDetalles([]);
        return;
      }
      setCarritoId(carrito.carrito_id);
      const rows = await getDetallesPorCarrito(carrito.carrito_id);
      setDetalles(rows);
    } catch (err) {
      const e = err as { response?: { data?: { message?: { value?: string } | string } }; message?: string };
      const m = e.response?.data?.message;
      setError((typeof m === "string" ? m : m?.value) || e.message || "No se pudo cargar el pedido.");
    } finally {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, usercod]);

  useEffect(() => { void cargar(); }, [cargar]);

  const productos = useMemo(() => detalles.map((item) => {
    const precio = num(item.precio_unitario);
    const bruto = precio * Number(item.cantidad);
    return {
      id: item.producto_id,
      nombre: item.producto?.producto_nombre ?? `Producto #${item.producto_id}`,
      sku: item.producto?.producto_sku ?? "",
      precio,
      cantidad: Number(item.cantidad),
      descuento: num(item.descuento),
      subtotal: num(item.subtotal) || bruto,
    };
  }), [detalles]);

  const subtotal = productos.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  const descuento = productos.reduce((sum, item) => sum + item.descuento, 0);
  const impuestoEstimado = Math.round((subtotal - descuento) * TAX_RATE_ESTIMATED * 100) / 100;
  const totalEstimado = subtotal + impuestoEstimado - descuento;

  const actualizar = (campo: keyof Direccion, valor: string) => setDireccion((actual) => ({ ...actual, [campo]: valor }));

  const continuar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!productos.length || !carritoId) {
      setError("Tu carrito está vacío. Agrega productos desde el catálogo.");
      return;
    }
    if (!direccion.receptor.trim() || !direccion.telefono.trim() || !direccion.departamento || !direccion.ciudad.trim() || !direccion.detalle.trim()) {
      setError("Completa todos los campos obligatorios de entrega.");
      return;
    }
    const direccionTexto = [
      `Recibe: ${direccion.receptor.trim()}`,
      `Teléfono: ${direccion.telefono.trim()}`,
      `Departamento: ${direccion.departamento}`,
      `Ciudad: ${direccion.ciudad.trim()}`,
      `Dirección: ${direccion.detalle.trim()}`,
      direccion.referencia.trim() ? `Referencia: ${direccion.referencia.trim()}` : "",
    ].filter(Boolean).join(" | ");
    if (direccionTexto.length > 250) {
      setError("La dirección completa supera los 250 caracteres permitidos por el servidor. Reduce los detalles o la referencia.");
      return;
    }

    const preview: CheckoutPreview = {
      usercod, carritoId, direccion, direccionTexto, productos,
      subtotal, descuento, impuestoEstimado, totalEstimado, observaciones: observaciones.trim(),
    };
    sessionStorage.removeItem("axume_order_result");
    sessionStorage.setItem("axume_checkout_preview", JSON.stringify(preview));
    navigate("/checkout/payment");
  };

  if (authLoading || loading) {
    return <main className="ax-checkout-page"><div className="ax-checkout-loading"><span className="ax-cart-spinner" /><h1>Preparando tu pedido</h1><p>Consultando el carrito y el inventario...</p></div></main>;
  }

  if (!isAuthenticated) {
    return <main className="ax-checkout-page"><section className="ax-checkout-empty"><h1>Inicia sesión para continuar</h1><p>Necesitas una cuenta para finalizar tu compra.</p><Link to="/login" className="ax-primary-btn">Iniciar sesión</Link></section></main>;
  }

  if (!productos.length) {
    return <main className="ax-checkout-page"><section className="ax-checkout-empty"><div className="ax-checkout-empty-icon">🧺</div><h1>Tu carrito está vacío</h1><p>Agrega productos del catálogo antes de iniciar el checkout.</p><Link to="/catalog" className="ax-primary-btn">Ir al catálogo</Link></section></main>;
  }

  return (
    <main className="ax-checkout-page">
      {/*<header className="ax-checkout-header"><Link to="/" className="ax-checkout-brand"><span>LA</span><strong>Lácteos Axúme<small>Calidad que nace de lo natural</small></strong></Link><Link to="/cart" className="ax-checkout-back">← Volver al carrito</Link></header>*/}
      <div className="ax-checkout-wrap">
        <div className="ax-checkout-heading"><span>FINALIZA TU PEDIDO</span><h1>Dirección de entrega</h1><p>Confirma los datos de recepción y revisa los productos de tu carrito.</p></div>
        <div className="ax-checkout-steps"><div className="active"><b>1</b><span>Entrega</span></div><i /><div><b>2</b><span>Pago</span></div><i /><div><b>3</b><span>Confirmación</span></div></div>
        <form className="ax-checkout-grid" onSubmit={continuar}>
          <section className="ax-checkout-main">
            <div className="ax-panel">
              <div className="ax-panel-title"><span className="ax-panel-icon">01</span><div><h2>Datos de entrega</h2><p>Indica quién recibirá el pedido y dónde entregarlo.</p></div></div>
              <div className="ax-form-grid">
                <label>Nombre de quien recibe *<input value={direccion.receptor} onChange={(e) => actualizar("receptor", e.target.value)} maxLength={70} placeholder="Nombre completo" /></label>
                <label>Teléfono de contacto *<input type="tel" value={direccion.telefono} onChange={(e) => actualizar("telefono", e.target.value)} maxLength={20} placeholder="Número de teléfono" /></label>
                <label>Departamento *<select value={direccion.departamento} onChange={(e) => actualizar("departamento", e.target.value)}><option value="">Selecciona un departamento</option>{["Atlántida","Choluteca","Colón","Comayagua","Copán","Cortés","El Paraíso","Francisco Morazán","Gracias a Dios","Intibucá","Islas de la Bahía","La Paz","Lempira","Ocotepeque","Olancho","Santa Bárbara","Valle","Yoro"].map((d) => <option key={d} value={d}>{d}</option>)}</select></label>
                <label>Ciudad o municipio *<input value={direccion.ciudad} onChange={(e) => actualizar("ciudad", e.target.value)} maxLength={60} placeholder="Ciudad o municipio" /></label>
                <label className="wide">Dirección exacta *<textarea rows={3} value={direccion.detalle} onChange={(e) => actualizar("detalle", e.target.value)} maxLength={120} placeholder="Colonia, calle, número de casa o punto de referencia" /></label>
                <label className="wide">Referencia adicional <input value={direccion.referencia} onChange={(e) => actualizar("referencia", e.target.value)} maxLength={80} placeholder="Indicaciones adicionales (opcional)" /></label>
                <label className="wide">Observaciones del pedido <textarea rows={2} value={observaciones} onChange={(e) => setObservaciones(e.target.value)} maxLength={450} placeholder="Indicaciones para preparar o entregar el pedido (opcional)" /></label>
              </div>
            </div>
            <div className="ax-panel ax-products-panel">
              <div className="ax-panel-title"><span className="ax-panel-icon">02</span><div><h2>Productos de tu pedido</h2><p>{productos.length} {productos.length === 1 ? "producto" : "productos"} agregados desde el catálogo.</p></div></div>
              <div className="ax-order-items">{productos.map((item) => <div className="ax-order-item" key={item.id}><div className="ax-order-thumb">LA</div><div className="ax-order-info"><strong>{item.nombre}</strong><small>{item.sku ? `SKU: ${item.sku} · ` : ""}Cantidad: {item.cantidad}</small></div><b>{money(item.subtotal)}</b></div>)}</div>
            </div>
          </section>
          <aside className="ax-summary">
            <span className="ax-summary-label">RESUMEN</span><h2>Tu pedido</h2>
            <div className="ax-summary-line"><span>Unidades</span><strong>{productos.reduce((sum, p) => sum + p.cantidad, 0)}</strong></div>
            <div className="ax-summary-line"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
            {descuento > 0 && <div className="ax-summary-line ax-summary-discount"><span>Descuentos</span><strong>− {money(descuento)}</strong></div>}
            <div className="ax-summary-line"><span>ISV estimado (15%)</span><strong>{money(impuestoEstimado)}</strong></div>
            <div className="ax-summary-total"><span>Total estimado</span><strong>{money(totalEstimado)}</strong></div>
            <p className="ax-summary-note">El total definitivo, los impuestos y los descuentos se calcularán nuevamente en el servidor al confirmar el pedido.</p>
            {error && <div className="ax-checkout-error" role="alert">{error}</div>}
            <button className="ax-primary-btn" type="submit">CONTINUAR AL PAGO <span>→</span></button>
            <div className="ax-safe-note">✓ Tus productos se consultan directamente desde tu carrito en la base de datos.</div>
          </aside>
        </form>
      </div>
      {/*<footer className="ax-checkout-footer">© 2026 Lácteos Axúme · Hecho con tradición.</footer>*/}
    </main>
  );
}
export default Checkout;
