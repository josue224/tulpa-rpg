// Tulpa RPG · credenciais TURN da call
// Recebe {campaign_id} de um usuário logado e membro da campanha e devolve {iceServers, provedores, ttl}
// com credenciais temporárias. As chaves ficam só nos segredos (Edge Functions > Secrets):
//   TURN_KEY_ID e TURN_KEY_API_TOKEN      Cloudflare Realtime TURN (principal)
//   METERED_DOMAIN e METERED_API_KEY      Metered / Open Relay (reserva, opcional), ex.: seuapp.metered.live
// Com os dois configurados, vão os dois: o navegador testa todos e usa o que responder.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const TTL = 86_400; // 24 h: cobre a sessão inteira
const PER_MINUTE = 12;
const hits = new Map<string, number[]>();
type Ice = { urls: string[]; username: string; credential: string };

function publishableKey(req: Request): string {
  const h = req.headers.get("apikey");
  if (h) return h;
  try {
    const k = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    if (k.default) return k.default;
  } catch (_) { /* ignora */ }
  return Deno.env.get("SUPABASE_ANON_KEY") || "";
}

// Um endereço por caminho (UDP, TCP e TLS na 443): muitos endereços deixam a conexão mais lenta.
function enxuga(list: unknown): Ice[] {
  const out: Ice[] = [];
  for (const s of Array.isArray(list) ? list : [list]) {
    if (!s || typeof s.username !== "string" || typeof s.credential !== "string") continue;
    const urls = ([] as unknown[]).concat(s.urls || []).filter((u): u is string => typeof u === "string" && /^turns?:/i.test(u));
    const igual = out.find((o) => o.username === s.username && o.credential === s.credential);
    if (igual) igual.urls.push(...urls);
    else if (urls.length) out.push({ urls, username: s.username, credential: s.credential });
  }
  return out.slice(0, 2).map((o) => {
    const tcp = (u: string) => /transport=tcp/i.test(u), tls = (u: string) => /^turns:/i.test(u);
    const plain = o.urls.filter((u) => !tls(u)), t = plain.filter(tcp), s = o.urls.filter(tls);
    const pick = [
      plain.find((u) => !tcp(u)),
      t.find((u) => /:80\b/.test(u)) || t[0],
      s.find((u) => /:443\b/.test(u)) || s[0],
    ].filter((u): u is string => !!u);
    return { ...o, urls: pick };
  }).filter((o) => o.urls.length);
}

async function busca(url: string, init: RequestInit = {}): Promise<unknown> {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(3500) });
  if (!r.ok) throw new Error("http " + r.status);
  return await r.json();
}

async function cloudflare(): Promise<Ice[]> {
  const id = Deno.env.get("TURN_KEY_ID"), token = Deno.env.get("TURN_KEY_API_TOKEN");
  if (!id || !token) return [];
  const j = await busca(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(id.trim())}/credentials/generate-ice-servers`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token.trim()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ttl: TTL }),
  }) as { iceServers?: unknown };
  return enxuga(j.iceServers);
}

async function metered(): Promise<Ice[]> {
  const key = Deno.env.get("METERED_API_KEY");
  const dom = (Deno.env.get("METERED_DOMAIN") || "").trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (!key || !dom) return [];
  return enxuga(await busca(`https://${dom}/api/v1/turn/credentials?apiKey=${encodeURIComponent(key.trim())}`));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  // 1) usuário logado
  const auth = req.headers.get("Authorization") || "", apikey = publishableKey(req), base = Deno.env.get("SUPABASE_URL");
  if (!/^Bearer\s+ey/.test(auth)) return json({ error: "Entre na sua conta." }, 401);
  let uid = "";
  try {
    const u = await fetch(`${base}/auth/v1/user`, { headers: { Authorization: auth, apikey } });
    if (u.ok) uid = (await u.json())?.id || "";
  } catch (_) { /* cai no 401 */ }
  if (!uid) return json({ error: "Sessão inválida. Entre de novo na conta." }, 401);

  // 2) limite por pessoa
  const now = Date.now(), recent = (hits.get(uid) || []).filter((t) => now - t < 60_000);
  if (recent.length >= PER_MINUTE) return json({ error: "Muitos pedidos seguidos." }, 429);
  recent.push(now);
  hits.set(uid, recent);

  // 3) membro da campanha: a leitura usa o token da pessoa, então quem decide é a RLS do banco
  let camp = "";
  try { camp = String((await req.json())?.campaign_id || ""); } catch (_) { /* cai no 400 */ }
  if (!/^[0-9a-f-]{36}$/i.test(camp)) return json({ error: "Campanha inválida." }, 400);
  try {
    const r = await fetch(`${base}/rest/v1/campaigns?id=eq.${camp}&select=id`, { headers: { Authorization: auth, apikey } });
    const l = r.ok ? await r.json() : [];
    if (!Array.isArray(l) || !l.length) return json({ error: "Você não faz parte desta campanha." }, 403);
  } catch (_) {
    return json({ error: "Não consegui conferir a campanha." }, 502);
  }

  // 4) os provedores são independentes: a falha de um não derruba o outro
  const [cf, mt] = await Promise.allSettled([cloudflare(), metered()]);
  const iceServers: Ice[] = [], provedores: string[] = [], falhas: string[] = [];
  for (const [nome, r] of [["Cloudflare", cf], ["Metered", mt]] as const) {
    if (r.status === "rejected") { falhas.push(nome); console.error(nome, String(r.reason?.message || r.reason).slice(0, 80)); }
    else if (r.value.length) { iceServers.push(...r.value); provedores.push(nome); }
  }
  return json({ iceServers, provedores, falhas, ttl: TTL });
});
