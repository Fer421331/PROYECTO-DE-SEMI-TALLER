import { useMemo } from "react";
import { Link, Navigate } from "react-router-dom";
import type { CheckoutPreview } from "./Checkout";
import type { VentaCheckout } from "../cart/carrito.service";
import "./PurchaseConfirmation.css";

type OrderResult = {
  venta: VentaCheckout;
  correoEnviado: boolean;
  paypalOrderId?: string | null;
  tipoPago: "paypal" | "pendiente";
  fechaConfirmacion: string;
};
const money = (v: number) => `L ${v.toLocaleString("es-HN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
function readJson<T>(key: string): T | null {
  try { const raw = sessionStorage.getItem(key); return raw ? JSON.parse(raw) as T : null; }
  catch { return null; }
}

export default function PurchaseConfirmation() {
  const result = useMemo(() => readJson<OrderResult>("axume_order_result"), []);
  const preview = useMemo(() => readJson<CheckoutPreview>("axume_checkout_preview"), []);
  if (!result?.venta?.venta_id || !preview) return <Navigate to="/cart" replace />;

  const venta = result.venta;
  const pagadoPaypal = result.tipoPago === "paypal" && Boolean(result.paypalOrderId);
  const total = Number(venta.venta_total ?? preview.totalEstimado);
  const estado = String(venta.venta_estado ?? "PEN").trim().toUpperCase();

  return (
    <main className="ax-confirm-page">
      {/*<header className="ax-confirm-header"><Link to="/" className="ax-confirm-brand"><span>LA</span><strong>Lácteos Axúme<small>Calidad que nace de lo natural</small></strong></Link></header>*/}
      <section className="ax-confirm-wrap">
        <div className="ax-confirm-card">
          <div className={`ax-confirm-symbol ${pagadoPaypal ? "is-paid" : "is-pending"}`}>{pagadoPaypal ? "✓" : "✓"}</div>
          <span className="ax-confirm-kicker">PEDIDO REGISTRADO CORRECTAMENTE</span>
          <h1>{pagadoPaypal ? "¡Tu pago fue aprobado!" : "¡Gracias por elegir Lácteos Axúme!"}</h1>
          <p className="ax-confirm-lead">{pagadoPaypal ? "PayPal confirmó la captura y el servidor registró tu venta." : "Recibimos tu pedido. El pago queda pendiente de acuerdo con el método seleccionado."}</p>
          <div className="ax-confirm-reference"><span>Número de pedido</span><strong>#{venta.venta_id}</strong></div>
          <div className="ax-confirm-status">
            <span>Estado de la venta</span><strong>{estado === "PEN" ? "Pendiente de confirmación" : estado}</strong>
          </div>
          {pagadoPaypal && result.paypalOrderId && <div className="ax-confirm-status"><span>Referencia PayPal</span><strong>{result.paypalOrderId}</strong></div>}
          <div className="ax-confirm-columns">
            <section className="ax-confirm-section"><h2>Dirección de entrega</h2><p><strong>{preview.direccion.receptor}</strong><br />{preview.direccion.telefono}<br />{preview.direccion.ciudad}, {preview.direccion.departamento}<br />{preview.direccion.detalle}{preview.direccion.referencia && <><br />Referencia: {preview.direccion.referencia}</>}</p></section>
            <section className="ax-confirm-section"><h2>Productos de tu pedido</h2><div className="ax-confirm-items">{preview.productos.map((item) => <div className="ax-confirm-item" key={item.id}><span>{item.nombre} <small>× {item.cantidad}</small></span><strong>{money(item.subtotal)}</strong></div>)}</div></section>
          </div>
          <div className="ax-confirm-breakdown">
            <div><span>Subtotal</span><strong>{money(Number(venta.venta_subtotal))}</strong></div>
            <div><span>Impuesto</span><strong>{money(Number(venta.venta_impuesto))}</strong></div>
            <div><span>Descuento</span><strong>− {money(Number(venta.venta_descuento))}</strong></div>
          </div>
          <div className="ax-confirm-total"><span>Total registrado</span><strong>{money(total)}</strong></div>
          <div className={`ax-confirm-notice ${pagadoPaypal ? "notice-success" : "notice-pending"}`}>
            {pagadoPaypal ? "PayPal informó que el pago fue completado. Conserva el número de pedido y la referencia de PayPal." : "Tu pedido fue registrado en el sistema. El estado de venta es pendiente; el pago se realizará según el método seleccionado."}
            {result.correoEnviado ? " Se envió el comprobante a tu correo." : " No se confirmó el envío de un correo de comprobante."}
          </div>
          <div className="ax-confirm-actions"><Link to="/history" className="ax-confirm-primary">VER MIS COMPRAS</Link><Link to="/catalog" className="ax-confirm-secondary">SEGUIR COMPRANDO</Link></div>
        </div>
        <p className="ax-confirm-help">¿Necesitas ayuda con tu pedido? Comunícate con el equipo de Lácteos Axúme.</p>
      </section>
      {/*<footer className="ax-confirm-footer">© 2026 Lácteos Axúme · Hecho con tradición.</footer>*/}
    </main>
  );
}
