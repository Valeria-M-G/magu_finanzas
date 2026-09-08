import { getStore } from "@netlify/blobs";


const unauthorized = () => new Response(JSON.stringify({ error: "No autorizado" }), {
  status: 401,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});

const emptyState = () => ({
  orders: [],
  finance: [],
  incomePrices: {},
  customExpenseItems: [],
  updatedAt: null
});

export default async (req) => {
  const expectedPassword = process.env.MAGU_PASSWORD;
  if (!expectedPassword) {
    return new Response(JSON.stringify({ error: "Falta configurar MAGU_PASSWORD en Netlify" }), { status: 500, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
  }
  const suppliedPassword = req.headers.get("x-magu-password") || "";
  if (suppliedPassword !== expectedPassword) return unauthorized();
  const store = getStore({ name: "magu-shared-account", consistency: "strong" });
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, max-age=0"
  };

  if (req.method === "GET") {
    const state = await store.get("account", { type: "json", consistency: "strong" });
    return new Response(JSON.stringify(state || emptyState()), { status: 200, headers });
  }

  if (req.method === "POST") {
    try {
      const body = await req.json();
      if (!body || typeof body !== "object") {
        return new Response(JSON.stringify({ error: "Datos inválidos" }), { status: 400, headers });
      }
      const state = {
        orders: Array.isArray(body.orders) ? body.orders : [],
        finance: Array.isArray(body.finance) ? body.finance : [],
        incomePrices: body.incomePrices && typeof body.incomePrices === "object" ? body.incomePrices : {},
        customExpenseItems: Array.isArray(body.customExpenseItems) ? body.customExpenseItems : [],
        updatedAt: new Date().toISOString()
      };
      const payload = JSON.stringify(state);
      if (payload.length > 4_500_000) {
        return new Response(JSON.stringify({ error: "El registro es demasiado grande" }), { status: 413, headers });
      }
      await store.set("account", payload);
      return new Response(JSON.stringify({ ok: true, updatedAt: state.updatedAt }), { status: 200, headers });
    } catch (error) {
      return new Response(JSON.stringify({ error: "No fue posible guardar" }), { status: 500, headers });
    }
  }

  return new Response(JSON.stringify({ error: "Método no permitido" }), { status: 405, headers });
};
