// compras-ler: lê faturas e fotos de compras para a app Compras (PWA).
// Só para quem tem acesso às compras (cs_pode). Usa a chave ANTHROPIC_API_KEY que já está nos segredos do projeto.
import { createClient } from "jsr:@supabase/supabase-js@2";

const MODELO = "claude-sonnet-5-5";
const MAX_IMAGENS = 6;
const MAX_BYTES = 5 * 1024 * 1024; // por imagem, em base64
const TIPOS = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function resposta(corpo: unknown, estado = 200) {
  return new Response(JSON.stringify(corpo), { status: estado, headers: { ...CORS, "Content-Type": "application/json" } });
}

export function extrairJson(texto: string): unknown {
  const t = texto.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  try { return JSON.parse(t); } catch { /* procura o primeiro objeto */ }
  const i = t.indexOf("{"), j = t.lastIndexOf("}");
  if (i >= 0 && j > i) { try { return JSON.parse(t.slice(i, j + 1)); } catch { /* sem JSON */ } }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return resposta({ erro: "Método não permitido." }, 405);
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
      auth: { persistSession: false },
    });
    const { data: pode, error: erroPode } = await sb.rpc("cs_pode");
    if (erroPode || pode !== true) return resposta({ erro: "Sem acesso.", codigo: "not_granted" }, 403);

    const corpo = await req.json().catch(() => null) as { prompt?: unknown; imagens?: unknown } | null;
    const prompt = typeof corpo?.prompt === "string" ? corpo.prompt : "";
    const imagens = Array.isArray(corpo?.imagens) ? corpo!.imagens as { tipo?: unknown; dados?: unknown }[] : [];
    if (!prompt || prompt.length > 30000) return resposta({ erro: "Pedido inválido.", codigo: "prompt_too_large" }, 400);
    if (imagens.length > MAX_IMAGENS) return resposta({ erro: "Demasiadas imagens.", codigo: "prompt_too_large" }, 413);
    const partes: unknown[] = [];
    for (const im of imagens) {
      const tipo = typeof im?.tipo === "string" ? im.tipo : "";
      const dados = typeof im?.dados === "string" ? im.dados : "";
      if (!TIPOS.includes(tipo) || !dados || dados.length > MAX_BYTES) return resposta({ erro: "Imagem inválida.", codigo: "image_rejected" }, 400);
      partes.push({ type: "image", source: { type: "base64", media_type: tipo, data: dados } });
    }
    partes.push({ type: "text", text: prompt + "\n\nResponde só com um objeto JSON válido, sem texto antes nem depois e sem blocos de código." });

    const chave = Deno.env.get("ANTHROPIC_API_KEY");
    if (!chave) return resposta({ erro: "Falta a chave da API.", codigo: "sampling_disabled" }, 500);
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": chave, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: MODELO, max_tokens: 8000, messages: [{ role: "user", content: partes }] }),
    });
    const j = await r.json().catch(() => null) as { content?: { type: string; text?: string }[]; stop_reason?: string } | null;
    if (r.status === 429 || r.status === 529) return resposta({ erro: "Muitos pedidos.", codigo: "rate_limited" }, 429);
    if (!r.ok || !j) return resposta({ erro: "A leitura falhou.", codigo: "falha" }, 502);
    const texto = (j.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join("");
    if (!texto.trim()) return resposta({ erro: "Resposta vazia.", codigo: "empty_completion" }, 502);
    const obj = extrairJson(texto);
    if (obj === null) return resposta({ erro: "Não percebi a resposta.", codigo: "invalid_json" }, 502);
    return resposta({ json: obj });
  } catch (_e) {
    return resposta({ erro: "A leitura falhou.", codigo: "falha" }, 500);
  }
});
