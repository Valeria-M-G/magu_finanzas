import { getStore } from "@netlify/blobs";

// Puerta pública restringida, solo para que el webhook de Mercado Pago
// (que vive en el sitio del armador, magu-pedidos.netlify.app) marque un
// pedido como pagado cuando el cliente completa el pago.
//
// Igual que new-order.mjs:
//  - NO pide la contraseña de admin.
//  - NUNCA devuelve el estado completo (pedidos de otros clientes, finanzas, etc.).
//  - Solo sabe hacer una cosa: actualizar el estado de pago de UN pedido
//    que ya existe (buscándolo por su id), nunca crear ni borrar pedidos.

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...CORS_HEADERS }
  });

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const ALLOWED_PAYMENT_STATUS = new Set(["Pendiente", "Anticipo", "Pagado"]);

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Datos inválidos" }, 400);
  }

  const orderId = String(body?.orderId || "").trim();
  if (!orderId) return json({ error: "Falta el id del pedido" }, 400);

  const paymentStatus = ALLOWED_PAYMENT_STATUS.has(body?.paymentStatus) ? body.paymentStatus : null;
  if (!paymentStatus) return json({ error: "paymentStatus inválido" }, 400);

  const store = getStore({ name: "magu-shared-account", consistency: "strong" });
  try {
    const state = await store.get("account", { type: "json", consistency: "strong" });
    const orders = Array.isArray(state?.orders) ? state.orders : [];
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx === -1) return json({ error: "No se encontró ese pedido" }, 404);

    const order = orders[idx];
    const paid = num(body?.paid);
    order.paymentStatus = paymentStatus;
    order.paid = paid > 0 ? paid : order.paid;
    if (paymentStatus === "Pagado") order.status = order.status === "Pendiente" ? order.status : order.status;
    order.mpPaymentId = body?.mpPaymentId ? String(body.mpPaymentId) : order.mpPaymentId;
    order.mpStatus = body?.mpStatus ? String(body.mpStatus) : order.mpStatus;

    orders[idx] = order;
    const nextState = { ...state, orders, updatedAt: new Date().toISOString() };
    await store.set("account", JSON.stringify(nextState));
  } catch (error) {
    return json({ error: "No fue posible actualizar el pedido" }, 500);
  }

  return json({ ok: true });
};
