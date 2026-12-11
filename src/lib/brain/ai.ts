/**
 * Optional AI, chosen in .env.local: AI_PROVIDER=gemini (needs AI_API_KEY) or ollama (runs on this computer).
 * Only the owner's own typed command is sent. Listings and web content are never fed back to it.
 */
export function aiName(env = process.env): string | null {
  if ((env.AI_PROVIDER === "gemini" || !env.AI_PROVIDER) && env.AI_API_KEY) return "Gemini";
  if (env.AI_PROVIDER === "ollama") return "Ollama (this computer)";
  return null;
}

export async function askAi(prompt: string, json: boolean, env = process.env, fetchImpl: typeof fetch = fetch, pictures: { mime: string; data: string }[] = []): Promise<string> {
  const signal = AbortSignal.timeout(60_000);
  if (env.AI_PROVIDER === "ollama") {
    const r = await fetchImpl("http://127.0.0.1:11434/api/chat", { method: "POST", signal, body: JSON.stringify({ model: env.AI_MODEL || "qwen2.5:1.5b", stream: false, ...(json ? { format: "json" } : {}), messages: [{ role: "user", content: prompt }] }) });
    if (!r.ok) throw new Error(`Ollama answered ${r.status}`);
    return String(((await r.json()) as { message?: { content?: string } }).message?.content ?? "");
  }
  // The light model first: quick, and enough for reading orders. If it is busy or hangs, try the bigger one.
  let r: Response | undefined, failure: unknown;
  for (const name of [env.AI_MODEL || "gemini-flash-lite-latest", "gemini-flash-latest"]) {
    try {
      r = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(name)}:generateContent`, { method: "POST", signal: AbortSignal.timeout(20_000), headers: { "content-type": "application/json", "x-goog-api-key": env.AI_API_KEY ?? "" }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }, ...pictures.map((p) => ({ inline_data: { mime_type: p.mime, data: p.data } }))] }], ...(json ? { generationConfig: { responseMimeType: "application/json" } } : {}) }) });
      if (r.status !== 503 && r.status !== 429) break;
    } catch (e) { failure = e; r = undefined; }
  }
  if (!r) throw new Error(`The AI service did not respond (${(failure as Error)?.name ?? "unknown"})`);
  if (!r.ok) throw new Error(`The AI service answered ${r.status}`);
  const body = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  return body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
}
