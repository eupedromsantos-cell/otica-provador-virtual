// Registra eventos anônimos (visita, produto, favorito, provador, whatsapp...).
// Funciona quando o banco D1 estiver ligado ao projeto com o nome DB.
// Sem o banco, responde 204 e não guarda nada.
const TIPOS = new Set(['visita', 'produto', 'favorito', 'provador', 'whatsapp', 'filtro', 'compartilhar']);

export async function onRequestPost({ request, env }) {
  if (!env.DB) return new Response(null, { status: 204 });
  // só aceita envios do próprio site e corpos pequenos
  const origem = request.headers.get('Origin');
  if (origem && new URL(origem).host !== new URL(request.url).host) return new Response(null, { status: 403 });
  const texto = await request.text();
  if (texto.length > 2000) return new Response(null, { status: 413 });
  let d;
  try { d = JSON.parse(texto); } catch { return new Response(null, { status: 400 }); }
  if (!TIPOS.has(d.tipo)) return new Response(null, { status: 400 });
  const curto = (v, n = 120) => (v == null ? null : String(v).slice(0, n));
  await env.DB.prepare(
    'INSERT INTO eventos (tipo, pagina, produto, fluxo, ref, origem, criado_em) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)'
  ).bind(curto(d.tipo, 20), curto(d.pagina), curto(d.produto, 300), curto(d.fluxo, 8), curto(d.ref, 12), curto(d.origem, 80), new Date().toISOString()).run();
  return new Response(null, { status: 204 });
}
