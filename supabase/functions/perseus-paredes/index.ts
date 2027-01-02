// Tulpa RPG · revisão das paredes detectadas no mapa
// Recebe {image: JPEG em base64 com as linhas numeradas, total} e devolve {remover, portas, paredes}.
// Usa o mesmo segredo GEMINI_API_KEY do Perseus; a chave nunca vai para o navegador.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const MODELS = (Deno.env.get("PERSEUS_MODELS") ||
  "gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite")
  .split(",").map((s) => s.trim()).filter(Boolean);

const hits = new Map<string, number[]>();
const PER_MINUTE = 4;

const PROMPT = (total: number) =>
  `A imagem é um mapa de RPG visto de cima. Sobre ele há ${total} linhas numeradas: verdes são candidatas a parede, azuis são candidatas a porta.
Devolva só os números que estão errados:
- "remover": linhas que NÃO são parede nem porta (móveis, prateleiras, tapetes, escadas, caixas, enfeites) ou porta sugerida onde há uma passagem aberta;
- "portas": linhas verdes que na verdade são uma porta ou portão;
- "paredes": linhas azuis que na verdade são parede sólida.
Na dúvida, não inclua o número.`;

function publishableKey(req: Request): string {
  const h = req.headers.get("apikey");
  if (h) return h;
  try {
    const k = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
    if (k.default) return k.default;
  } catch (_) { /* ignora */ }
  return Deno.env.get("SUPABASE_ANON_KEY") || "";
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const auth = req.headers.get("Authorization") || "";
  if (!/^Bearer\s+ey/.test(auth)) return json({ error: "entre na sua conta" }, 401);
  let userId = "";
  try {
    const u = await fetch(`${Deno.env.get("SUPABASE_URL")}/auth/v1/user`, {
      headers: { Authorization: auth, apikey: publishableKey(req) },
    });
    if (u.ok) userId = (await u.json())?.id || "";
  } catch (_) { /* cai no erro abaixo */ }
  if (!userId) return json({ error: "sessão inválida, entre de novo" }, 401);

  const now = Date.now();
  const recent = (hits.get(userId) || []).filter((t) => now - t < 60_000);
  if (recent.length >= PER_MINUTE) return json({ error: "muitos pedidos seguidos, espere um minuto" }, 429);
  recent.push(now);
  hits.set(userId, recent);

  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return json({ error: "falta o segredo GEMINI_API_KEY" }, 503);
  let body: { image?: unknown; total?: unknown };
  try { body = await req.json(); } catch (_) { return json({ error: "pedido inválido" }, 400); }
  const image = String(body.image || "");
  const total = Math.max(0, Math.min(800, Number(body.total) || 0));
  if (!total || image.length < 100 || image.length > 3_000_000) return json({ error: "imagem inválida ou grande demais" }, 400);

  const list = { type: "ARRAY", items: { type: "INTEGER" } };
  let last = "sem modelos disponíveis";
  for (const model of MODELS) {
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 60_000);
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        signal: ctl.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ inlineData: { mimeType: "image/jpeg", data: image } }, { text: PROMPT(total) }] }],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 8192,
            responseMimeType: "application/json",
            responseSchema: { type: "OBJECT", properties: { remover: list, portas: list, paredes: list }, required: ["remover", "portas", "paredes"] },
          },
        }),
      }).finally(() => clearTimeout(timer));
      if (!r.ok) { last = `${model}: HTTP ${r.status}`; continue; }
      const j = await r.json();
      const text = (j?.candidates?.[0]?.content?.parts || [])
        .filter((p: { thought?: boolean }) => !p?.thought)
        .map((p: { text?: string }) => p?.text || "").join("");
      const out = JSON.parse(text);
      return json({ remover: out.remover || [], portas: out.portas || [], paredes: out.paredes || [], model });
    } catch (e) {
      last = `${model}: ${(e as Error)?.name === "AbortError" ? "tempo esgotado" : "falha na resposta"}`;
    }
  }
  return json({ error: `a IA não respondeu (${last})` }, 503);
});
