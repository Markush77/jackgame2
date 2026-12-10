// Jack Game 2 · Aviso por email al negocio cuando entra una venta
// Lo llama la base de datos (trigger + pg_net) con { order_id } cuando:
//   - se confirma un pago online (payment_status -> paid)
//   - se reserva un pedido para pagar en efectivo
// Es idempotente: cada pedido se avisa una sola vez (orders.notified_at).
import { createClient } from "npm:@supabase/supabase-js@2";

const RESEND_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const FROM = Deno.env.get("NOTIFY_FROM") ?? "Jack Game 2 <onboarding@resend.dev>";
const SITE_URL = Deno.env.get("JG_SITE_URL") ?? "https://jackgame2.pages.dev";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
const money = (n: number) => "$U " + Math.round(Number(n)).toLocaleString("es-UY");
const esc = (s: string) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ZONE: Record<string, string> = { local: "Paso de los Toros", interior: "Interior del país" };

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const { order_id } = await req.json().catch(() => ({}));
  if (typeof order_id !== "string") return json({ error: "order_id" }, 400);
  if (!RESEND_KEY) return json({ skipped: "RESEND_API_KEY no configurada" }, 503);

  const { data: o } = await db.from("orders").select("*").eq("id", order_id).maybeSingle();
  if (!o) return json({ error: "not found" }, 404);
  if (o.notified_at) return json({ skipped: "ya avisado" });
  const qualifies = o.payment_status === "paid" || (o.payment_method === "cash" && o.status !== "cancelled");
  if (!qualifies) return json({ skipped: "no corresponde" });

  // Reservamos el aviso antes de enviar para no duplicar si llegan dos llamadas juntas
  const { data: claimed } = await db.from("orders").update({ notified_at: new Date().toISOString() })
    .eq("id", order_id).is("notified_at", null).select("id");
  if (!claimed?.length) return json({ skipped: "ya avisado" });

  const { data: s } = await db.from("site_settings").select("notify_emails").eq("id", 1).maybeSingle();
  let to = (s?.notify_emails ?? "").split(/[,;\s]+/).map((e: string) => e.trim()).filter((e: string) => e.includes("@"));
  if (!to.length) {
    const { data: owners } = await db.from("admin_users").select("email").eq("role", "owner");
    to = (owners ?? []).map((x: { email: string }) => x.email);
  }
  if (!to.length) return json({ skipped: "sin destinatarios" });

  const paid = o.payment_status === "paid";
  const subject = paid
    ? `💰 Nueva venta pagada #${o.order_number} · ${money(o.total)}`
    : `🛒 Nueva reserva #${o.order_number} (paga en efectivo) · ${money(o.total)}`;
  const rows = (o.items as any[]).map((i) =>
    `<tr><td style="padding:6px 0">${i.qty} × ${esc(i.name)}${i.variant ? ` <span style="color:#64748b">(${esc(i.variant)})</span>` : ""}</td><td style="padding:6px 0;text-align:right">${money(i.unit_price * i.qty)}</td></tr>`).join("");
  const delivery = o.delivery_method === "pickup" ? "Retiro en el local" : `Envío a domicilio${o.shipping_zone ? ` (${ZONE[o.shipping_zone]})` : ""} — ${esc(o.address ?? "")}`;
  const phone = String(o.customer_phone ?? "").replace(/\D/g, "");
  const wa = phone ? `https://wa.me/${phone.startsWith("598") ? phone : "598" + phone.replace(/^0/, "")}` : "";
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#0f172a">
    <h2 style="margin:0 0 4px">${paid ? "💰 ¡Venta pagada!" : "🛒 Nueva reserva"} · Pedido #${o.order_number}</h2>
    <p style="margin:0 0 16px;color:#475569">${paid ? "El cliente ya pagó online con Mercado Pago." : "El cliente paga en efectivo al retirar."}</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}
      ${Number(o.discount) > 0 ? `<tr><td style="color:#16a34a">Descuento</td><td style="text-align:right;color:#16a34a">-${money(o.discount)}</td></tr>` : ""}
      ${Number(o.shipping_cost) > 0 ? `<tr><td>Envío</td><td style="text-align:right">${money(o.shipping_cost)}</td></tr>` : ""}
      <tr><td style="padding-top:8px;border-top:1px solid #e2e8f0"><b>Total</b></td><td style="padding-top:8px;border-top:1px solid #e2e8f0;text-align:right"><b>${money(o.total)}</b></td></tr>
    </table>
    <h3 style="margin:20px 0 6px">Cliente</h3>
    <p style="margin:0;font-size:14px;line-height:1.6">
      ${esc(o.customer_name)}<br>📞 ${esc(o.customer_phone)}${o.customer_email ? `<br>✉️ ${esc(o.customer_email)}` : ""}<br>
      🚚 ${delivery}${o.notes ? `<br>📝 ${esc(o.notes)}` : ""}
    </p>
    <p style="margin:24px 0">
      <a href="${SITE_URL}/admin" style="background:#3B82F6;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:bold">Ver en el panel</a>
      ${wa ? `&nbsp; <a href="${wa}" style="background:#25D366;color:#05290f;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:bold">WhatsApp al cliente</a>` : ""}
    </p>
  </div>`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to, subject, html, reply_to: o.customer_email ?? undefined }),
  });
  if (!r.ok) {
    const err = await r.text();
    console.error("Resend", r.status, err);
    await db.from("orders").update({ notified_at: null }).eq("id", order_id); // permitir reintento
    return json({ error: "No se pudo enviar el email", detail: err }, 502);
  }
  return json({ ok: true, to });
});
