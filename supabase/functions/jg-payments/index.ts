// Jack Game 2 · Pagos online con Mercado Pago Checkout Pro
// POST { action: "create", order_id }  -> { init_point }
// POST { action: "pay", order_id, form }  -> pago con tarjeta dentro de la web (sin cuenta de MP)
// POST ?source=mp (webhook de Mercado Pago) -> actualiza el pedido consultando la API de MP
import { createClient } from "npm:@supabase/supabase-js@2";

const SITE_URL = Deno.env.get("JG_SITE_URL") ?? "https://jackgame2.pages.dev";
const MP_TOKEN = Deno.env.get("MP_ACCESS_TOKEN") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const db = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function mp(path: string, init: RequestInit = {}) {
  const r = await fetch(`https://api.mercadopago.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${MP_TOKEN}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Mercado Pago ${r.status} ${path.split("?")[0]}: ${JSON.stringify(data).slice(0, 800)}`);
  return data;
}

// Pedido listo para cobrar, o la respuesta de error
async function payableOrder(orderId: string): Promise<{ o?: any; err?: Response }> {
  const { data: o, error } = await db.from("orders").select("*").eq("id", orderId).maybeSingle();
  if (error || !o) return { err: json({ error: "Pedido no encontrado" }, 404) };
  if (o.payment_method !== "mercadopago") return { err: json({ error: "Este pedido no es de pago online" }, 400) };
  if (o.payment_status === "paid") return { err: json({ error: "Este pedido ya está pagado" }, 400) };
  if (o.status === "cancelled") return { err: json({ error: "El pedido fue cancelado (venció el plazo de pago). Hacé un nuevo pedido." }, 400) };
  const expires = new Date(o.created_at).getTime() + 40 * 60 * 1000;
  if (expires < Date.now() + 60 * 1000) return { err: json({ error: "Venció el plazo para pagar este pedido. Hacé un nuevo pedido." }, 400) };
  return { o };
}

// Aplica al pedido el resultado real de un pago de Mercado Pago (lo usan el webhook y el pago con tarjeta)
async function applyPayment(p: any) {
  const orderId = p.external_reference;
  if (!orderId) return;
  const { data: o } = await db.from("orders").select("*").eq("id", orderId).maybeSingle();
  if (!o) return;
  if (p.status === "approved") {
    if (Math.abs(Number(p.transaction_amount) - Number(o.total)) > 1) {
      console.error("Monto no coincide", orderId, p.transaction_amount, o.total);
      return;
    }
    const patch: Record<string, unknown> = { payment_status: "paid", mp_payment_id: String(p.id), paid_at: p.date_approved ?? new Date().toISOString() };
    if (o.status === "pending" || o.status === "cancelled") patch.status = "confirmed";
    const { error } = await db.from("orders").update(patch).eq("id", orderId);
    if (error) {
      // p.ej. se había cancelado y ya no hay stock para reactivarlo: queda registrado como pagado para reintegrar
      await db.from("orders").update({ payment_status: "paid", mp_payment_id: String(p.id), paid_at: new Date().toISOString(), notes: `${o.notes ?? ""}\n⚠️ Pago aprobado tras cancelación (${error.message}). Revisar/reintegrar.`.trim() }).eq("id", orderId);
    }
  } else if (["refunded", "charged_back"].includes(p.status)) {
    await db.from("orders").update({ payment_status: "refunded" }).eq("id", orderId);
  } else if (["rejected", "cancelled"].includes(p.status) && o.payment_status !== "paid") {
    await db.from("orders").update({ payment_status: "rejected", mp_payment_id: String(p.id) }).eq("id", orderId);
  }
}

const REJECT: Record<string, string> = {
  cc_rejected_insufficient_amount: "La tarjeta no tiene saldo suficiente.",
  cc_rejected_bad_filled_security_code: "El código de seguridad no es correcto.",
  cc_rejected_bad_filled_date: "La fecha de vencimiento no es correcta.",
  cc_rejected_bad_filled_card_number: "El número de tarjeta no es correcto.",
  cc_rejected_bad_filled_other: "Revisá los datos de la tarjeta.",
  cc_rejected_call_for_authorize: "Tu banco pide que autorices este pago. Llamalos y probá de nuevo.",
  cc_rejected_card_disabled: "La tarjeta no está activa. Llamá a tu banco para activarla.",
  cc_rejected_duplicated_payment: "Ya hiciste un pago igual hace instantes.",
  cc_rejected_max_attempts: "Llegaste al límite de intentos. Probá con otra tarjeta.",
  cc_rejected_high_risk: "El pago fue rechazado por seguridad. Probá con otra tarjeta o con tu cuenta de Mercado Pago.",
  cc_rejected_blacklist: "No se pudo procesar el pago con esta tarjeta. Probá con otra.",
  cc_rejected_insufficient_data: "Faltan datos del titular de la tarjeta.",
};

// Pago con tarjeta dentro de la web (Card Payment Brick): el monto lo pone el servidor, nunca el navegador
async function payWithCard(orderId: string, form: any, ip: string) {
  const { o, err } = await payableOrder(orderId);
  if (err) return err;
  if (!form?.token || !form?.payment_method_id) return json({ error: "Faltan los datos de la tarjeta" }, 400);
  // Límite de intentos (evita que usen la tienda para probar tarjetas robadas)
  const msg = "Hiciste demasiados intentos. Esperá un rato o pagá con tu cuenta de Mercado Pago.";
  for (const [bucket, key, max] of [["card_order", o.id, 6], ["card_ip", ip, 15]] as const) {
    const { error: rl } = await db.rpc("jg_rate_hit", { p_bucket: bucket, p_key: key, p_max: max, p_window: "1 hour", p_msg: msg });
    if (rl) return json({ error: msg }, 429);
  }
  console.log("pago tarjeta", JSON.stringify({ order: o.order_number, pm: form.payment_method_id, issuer: form.issuer_id, inst: form.installments, idType: form.payer?.identification?.type, tokenLen: String(form.token).length }));
  const p = await mp("/v1/payments", {
    method: "POST",
    headers: { "X-Idempotency-Key": `${o.id}-${form.token}` },
    body: JSON.stringify({
      transaction_amount: Number(o.total),
      token: form.token,
      description: `Pedido #${o.order_number} · Jack Game 2`,
      installments: Math.min(Math.max(Number(form.installments) || 1, 1), 12),
      payment_method_id: form.payment_method_id,
      issuer_id: form.issuer_id || undefined,
      payer: {
        email: form.payer?.email || o.customer_email || undefined,
        identification: form.payer?.identification?.number ? form.payer.identification : undefined,
        first_name: String(o.customer_name || "").split(" ")[0] || undefined,
      },
      external_reference: o.id,
      notification_url: `${SUPABASE_URL}/functions/v1/jg-payments?source=mp`,
      statement_descriptor: "JACKGAME2",
      binary_mode: true,
    }),
  });
  await applyPayment(p);
  return json({ status: p.status, detail: p.status === "approved" ? null : (REJECT[p.status_detail] ?? "El pago fue rechazado. Probá con otra tarjeta o con tu cuenta de Mercado Pago.") });
}

async function createPreference(orderId: string) {
  const { o, err } = await payableOrder(orderId);
  if (err) return err;

  const items = (o.items as any[]).map((i) => ({
    id: String(i.product_id),
    title: i.variant ? `${i.name} (${i.variant})` : i.name,
    quantity: Number(i.qty),
    unit_price: Number(i.unit_price),
    currency_id: "UYU",
    picture_url: i.image?.startsWith("http") ? i.image : i.image ? `${SITE_URL}${i.image}` : undefined,
  }));
  if (Number(o.shipping_cost) > 0) {
    items.push({ id: "envio", title: "Envío", quantity: 1, unit_price: Number(o.shipping_cost), currency_id: "UYU", picture_url: undefined });
  }
  const back = `${SITE_URL}/pedido/${o.id}`;
  const expires = new Date(new Date(o.created_at).getTime() + 40 * 60 * 1000);
  const pref = await mp("/checkout/preferences", {
    method: "POST",
    body: JSON.stringify({
      items,
      payer: { name: o.customer_name, email: o.customer_email ?? undefined },
      external_reference: o.id,
      back_urls: { success: back, failure: back, pending: back },
      auto_return: "approved",
      notification_url: `${SUPABASE_URL}/functions/v1/jg-payments?source=mp`,
      statement_descriptor: "JACKGAME2",
      binary_mode: true,
      expires: true,
      expiration_date_to: expires.toISOString(),
      payment_methods: { excluded_payment_types: [{ id: "ticket" }, { id: "atm" }], installments: 12 },
    }),
  });
  await db.from("orders").update({ mp_preference_id: pref.id }).eq("id", o.id);
  return json({ init_point: pref.init_point });
}

async function handleWebhook(req: Request, url: URL) {
  let body: any = {};
  try { body = await req.json(); } catch { /* MP a veces envía solo query params */ }
  const topic = url.searchParams.get("type") ?? url.searchParams.get("topic") ?? body.type ?? body.topic;
  const paymentId = body?.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id");
  if (topic !== "payment" || !paymentId) return json({ ok: true, ignored: true });

  // Nunca confiamos en el body: consultamos el pago real en Mercado Pago
  const p = await mp(`/v1/payments/${paymentId}`);
  await applyPayment(p);
  return json({ ok: true });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = new URL(req.url);
  try {
    if (!MP_TOKEN) return json({ error: "Los pagos online todavía no están configurados.", code: "not_configured" }, 503);
    if (url.searchParams.get("source") === "mp" || url.searchParams.get("topic") || url.searchParams.get("type")) {
      return await handleWebhook(req, url);
    }
    // Lista pública de medios de pago habilitados (logos oficiales de Mercado Pago) para mostrar en el checkout
    if (req.method === "GET" && url.searchParams.get("action") === "methods") {
      const all = await mp("/v1/payment_methods");
      const list = (all as any[])
        .filter((m) => m.status === "active" && !["ticket", "atm", "bank_transfer"].includes(m.payment_type_id))
        .map((m) => ({ id: m.id, name: m.name, type: m.payment_type_id, thumb: m.secure_thumbnail || m.thumbnail }));
      return new Response(JSON.stringify(list), { headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "public, max-age=86400" } });
    }
    // Diagnóstico: ¿el token es de una cuenta de prueba? (no expone datos personales)
    if (req.method === "GET" && url.searchParams.get("action") === "account") {
      const me = await mp("/users/me");
      return json({ test: Array.isArray(me.tags) && me.tags.includes("test_user"), site: me.site_id, tags: me.tags });
    }
    const body = await req.json().catch(() => ({}));
    if (body.action === "create" && typeof body.order_id === "string") return await createPreference(body.order_id);
    if (body.action === "pay" && typeof body.order_id === "string") return await payWithCard(body.order_id, body.form, (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "sin-ip");
    return json({ error: "Solicitud inválida" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: "No se pudo procesar el pago. Intentá de nuevo." }, 500);
  }
});
