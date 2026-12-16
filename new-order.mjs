import { getStore } from "@netlify/blobs";

// Puerta pública solo para recibir pedidos nuevos del armador de clientes.
// A diferencia de state.mjs, esta función:
//  - NO pide la contraseña de admin (la usan clientes anónimos desde el armador).
//  - NUNCA devuelve el estado completo (pedidos de otros clientes, finanzas, etc.).
//  - Solo sabe hacer una cosa: agregar un pedido nuevo a la lista "orders".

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

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const emptyState = () => ({
  orders: [],
  finance: [],
  incomePrices: {},
  customExpenseItems: [],
  updatedAt: null
});

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Datos inválidos" }, 400);
  }

  const customer = String(body?.customer || "").trim();
  const packs = Array.isArray(body?.packs) ? body.packs : [];
  const flavors = Array.isArray(body?.flavors) ? body.flavors : [];
  if (!customer) return json({ error: "Falta el nombre del cliente" }, 400);
  if (!packs.length) return json({ error: "El pedido no trae presentaciones" }, 400);

  const shippingFee = num(body?.shippingFee);

  const order = {
    id: String(body?.orderId || "").trim() || ("web_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7)),
    customer,
    phone: String(body?.phone || "").trim(),
    deliveryDate: String(body?.deliveryDate || "").trim(),
    deliveryTime: String(body?.deliveryTime || "").trim(),
    deliveryPlace: String(body?.deliveryPlace || "").trim(),
    paymentMethod: String(body?.paymentMethod || "Efectivo").trim(),
    extra: 0,
    extraConcept: "",
    discount: 0,
    cardSurcharge: 0,
    subtotal: num(body?.subtotal ?? body?.total),
    shippingFee,
    coupon: false,
    freeCookies: 0,
    notes: shippingFee > 0 ? `Pedido hecho por el cliente en el armador web. Incluye $${shippingFee} de envío.` : "Pedido hecho por el cliente en el armador web.",
    total: num(body?.total),
    needsCoordination: body?.needsCoordination === true,
    coordinated: false,
    cookies: num(body?.cookies),
    packs: packs.map(p => ({
      id: String(p.id || ""),
      label: String(p.label || "Presentación"),
      qty: Math.max(1, num(p.qty) || 1),
      size: Math.max(1, num(p.size) || 1),
      grams: Math.max(1, num(p.grams) || 90),
      price: num(p.price)
    })),
    flavors: flavors.map(f => ({ id: String(f.id || ""), name: String(f.name || "Sabor"), qty: Math.max(0, num(f.qty)) })),
    status: "Pendiente",
    paid: 0,
    paymentStatus: "Pendiente",
    createdAt: today(),
    source: "armador-web"
  };

  const store = getStore({ name: "magu-shared-account", consistency: "strong" });
  try {
    const state = (await store.get("account", { type: "json", consistency: "strong" })) || emptyState();
    const orders = Array.isArray(state.orders) ? state.orders : [];
    orders.push(order);
    const nextState = { ...state, orders, updatedAt: new Date().toISOString() };
    await store.set("account", JSON.stringify(nextState));
  } catch (error) {
    return json({ error: "No fue posible guardar el pedido" }, 500);
  }

  return json({ ok: true, id: order.id });
};
