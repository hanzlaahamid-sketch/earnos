/**
 * Optional AI, chosen in .env.local: AI_PROVIDER=gemini (needs AI_API_KEY) or ollama (runs on this computer).
 * Only the owner's own typed command is sent. Listings and web content are never fed back to it.
 */
export function aiName(env = process.env): string | null {
  if ((env.AI_PROVIDER === "gemini" || !env.AI_PROVIDER) && env.AI_API_KEY) return "Gemini";
  if (env.AI_PROVIDER === "ollama") return "Ollama (this computer)";
  return null;
}

export async function askAi(prompt: string, json: boolean, env = process.env, fetchImpl: typeof fetch = fetch, pictures: { mime: string; data: string }[] = [], deep = false): Promise<string> {
  const signal = AbortSignal.timeout(60_000);
  if (env.AI_PROVIDER === "ollama") {
    const r = await fetchImpl("http://127.0.0.1:11434/api/chat", { method: "POST", signal, body: JSON.stringify({ model: env.AI_MODEL || "qwen2.5:1.5b", stream: false, ...(json ? { format: "json" } : {}), messages: [{ role: "user", content: prompt }] }) });
    if (!r.ok) throw new Error(`Ollama answered ${r.status}`);
    return String(((await r.json()) as { message?: { content?: string } }).message?.content ?? "");
  }
  // Any one model can hang or be busy. Ask the first; if it is slow or fails, ask another as well and
  // take whichever answers properly first. Pictures are slower, so they get more patience.
  const models = deep ? ["gemini-flash-latest", "gemini-3.5-flash-lite"] : [...new Set([env.AI_MODEL || "gemini-flash-lite-latest", "gemini-3.1-flash-lite", "gemini-3.1-flash-lite-preview"])];
  const patience = deep ? 25_000 : pictures.length ? 9_000 : 2_500, limit = deep || pictures.length ? 45_000 : 20_000;
  const body = JSON.stringify({ contents: [{ parts: [{ text: prompt }, ...pictures.map((p) => ({ inline_data: { mime_type: p.mime, data: p.data } }))] }], ...(json ? { generationConfig: { responseMimeType: "application/json" } } : {}) });
  const stop = new AbortController();
  return new Promise<string>((resolve, reject) => {
    let started = 0, failed = 0, timer: ReturnType<typeof setTimeout> | undefined;
    const give = (outcome: () => void) => { clearTimeout(timer); clearTimeout(deadline); stop.abort(); outcome(); };
    const deadline = setTimeout(() => give(() => reject(new Error("The AI service did not respond in time"))), limit);
    const next = () => {
      clearTimeout(timer);
      if (started >= models.length) return;
      const name = models[started++];
      timer = setTimeout(next, patience);
      void (async () => {
        const r = await fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(name)}:generateContent`, { method: "POST", signal: stop.signal, headers: { "content-type": "application/json", "x-goog-api-key": env.AI_API_KEY ?? "" }, body });
        if (!r.ok) throw new Error(`The AI service answered ${r.status}`);
        const answer = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        const text = answer.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
        if (!text.trim()) throw new Error("The AI service sent an empty answer");
        give(() => resolve(text));
      })().catch((e: Error) => {
        if (stop.signal.aborted) return;
        if (++failed >= models.length) give(() => reject(e)); else next();
      });
    };
    next();
  });
}
