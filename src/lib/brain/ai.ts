/**
 * AI engine for EarnOS Brain.
 * Supports Gemini (default, with thinking + multi-turn + systemInstruction), OpenAI-compatible APIs
 * (OpenAI, OpenRouter, Groq, Mistral, etc.), Cloudflare Workers AI (Llama 3.3 70B), and Ollama (local).
 * When multiple provider keys are set in .env.local, Brain automatically rotates across free tiers:
 *   Primary -> Groq (GROQ_API_KEY) -> OpenRouter (OPENROUTER_API_KEY) -> Mistral (MISTRAL_API_KEY) -> Cloudflare AI.
 */
export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

export interface AiExtra {
  system?: string;
  history?: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
  thinkingBudget?: number;
}

const hasCloudflareAi = (env = process.env) =>
  /^[a-f0-9]{32}$/i.test(env.CF_ACCOUNT_ID ?? "") && !!env.CF_API_TOKEN;

interface OpenAiCompatTarget {
  label: string;
  baseUrl: string;
  apiKey: string;
  model: string;
  headers?: Record<string, string>;
}

/** Optional free-tier OpenAI-compatible backup providers, activated automatically when keys are set. */
function freeBackupTargets(env = process.env): OpenAiCompatTarget[] {
  const targets: OpenAiCompatTarget[] = [];
  if (env.GROQ_API_KEY) {
    targets.push({
      label: "Groq",
      baseUrl: "https://api.groq.com/openai/v1",
      apiKey: env.GROQ_API_KEY,
      model: env.GROQ_MODEL || "llama-3.3-70b-versatile",
    });
  }
  if (env.OPENROUTER_API_KEY) {
    targets.push({
      label: "OpenRouter",
      baseUrl: "https://openrouter.ai/api/v1",
      apiKey: env.OPENROUTER_API_KEY,
      model: env.OPENROUTER_MODEL || "deepseek/deepseek-r1-0528:free",
      headers: { "HTTP-Referer": env.APP_URL || "https://earnos-sand.vercel.app", "X-Title": "EarnOS Brain" },
    });
  }
  if (env.MISTRAL_API_KEY) {
    targets.push({
      label: "Mistral",
      baseUrl: "https://api.mistral.ai/v1",
      apiKey: env.MISTRAL_API_KEY,
      model: env.MISTRAL_MODEL || "mistral-small-latest",
    });
  }
  return targets;
}

export function availableAiProviders(env = process.env): string[] {
  const list: string[] = [];
  if (env.AI_PROVIDER === "openai" && env.AI_API_KEY) list.push(env.AI_MODEL || "OpenAI");
  if ((env.AI_PROVIDER === "gemini" || !env.AI_PROVIDER) && env.AI_API_KEY) list.push("Gemini");
  if (env.AI_PROVIDER === "ollama") list.push("Ollama (this computer)");
  for (const t of freeBackupTargets(env)) list.push(t.label);
  if (hasCloudflareAi(env)) list.push("Cloudflare AI");
  return list;
}

export function aiName(env = process.env): string | null {
  return availableAiProviders(env)[0] ?? null;
}

/** Robustly parses JSON from an AI response, stripping markdown fences or surrounding prose. */
export function parseAiJson<T = Record<string, unknown>>(text: string): T {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Find the outermost balanced JSON object in case the model added brief text around it.
    const start = cleaned.indexOf("{");
    if (start === -1) throw new Error("No JSON object in AI answer");
    let depth = 0;
    let inString = false;
    let escape = false;
    for (let i = start; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (inString) {
        if (escape) escape = false;
        else if (ch === "\\") escape = true;
        else if (ch === '"') inString = false;
      } else {
        if (ch === '"') inString = true;
        else if (ch === "{") depth++;
        else if (ch === "}") {
          depth--;
          if (depth === 0) return JSON.parse(cleaned.slice(start, i + 1)) as T;
        }
      }
    }
    throw new Error("Incomplete JSON object in AI answer");
  }
}

async function askCloudflare(
  prompt: string,
  json: boolean,
  env: NodeJS.ProcessEnv,
  fetchImpl: typeof fetch,
  extra?: AiExtra,
): Promise<string> {
  const messages: { role: "system" | "user" | "assistant"; content: string }[] = [];
  if (extra?.system) messages.push({ role: "system", content: extra.system + (json ? "\n\nRespond with valid JSON only, no markdown fences." : "") });
  else if (json) messages.push({ role: "system", content: "Respond with valid JSON only, no markdown fences." });
  for (const m of extra?.history ?? []) {
    if (m.text.trim()) messages.push({ role: m.role, content: m.text });
  }
  messages.push({ role: "user", content: prompt });
  const cfModel = (env.CF_TEXT_MODEL || "@cf/meta/llama-3.3-70b-instruct-fp8-fast").replace(/[^a-zA-Z0-9@/._-]/g, "");
  const r = await fetchImpl(
    `https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/ai/run/${cfModel}`,
    {
      method: "POST",
      signal: AbortSignal.timeout(45_000),
      headers: { "content-type": "application/json", authorization: `Bearer ${env.CF_API_TOKEN}` },
      body: JSON.stringify({
        messages,
        max_tokens: extra?.maxTokens ?? 2048,
        temperature: extra?.temperature ?? (json ? 0.3 : 0.7),
      }),
    },
  );
  if (!r.ok) throw new Error(`Cloudflare AI answered ${r.status}`);
  const body = (await r.json()) as { result?: { response?: unknown } };
  const text = typeof body.result?.response === "string"
    ? body.result.response
    : body.result?.response != null ? JSON.stringify(body.result.response) : "";
  if (!text.trim()) throw new Error("Cloudflare AI sent an empty answer");
  return text;
}

async function askOpenAiTarget(
  target: OpenAiCompatTarget,
  prompt: string,
  json: boolean,
  fetchImpl: typeof fetch,
  pictures: { mime: string; data: string }[],
  deep: boolean,
  extra?: AiExtra,
): Promise<string> {
  const base = target.baseUrl.replace(/\/+$/, "");
  const messages: { role: string; content: unknown }[] = [];
  if (extra?.system) messages.push({ role: "system", content: extra.system });
  for (const m of extra?.history ?? []) {
    if (m.text.trim()) messages.push({ role: m.role, content: m.text });
  }
  const userContent = pictures.length
    ? [{ type: "text", text: prompt }, ...pictures.map((p) => ({ type: "image_url", image_url: { url: `data:${p.mime};base64,${p.data}` } }))]
    : prompt;
  messages.push({ role: "user", content: userContent });
  const r = await fetchImpl(`${base}/chat/completions`, {
    method: "POST",
    signal: AbortSignal.timeout(60_000),
    headers: { "content-type": "application/json", authorization: `Bearer ${target.apiKey}`, ...target.headers },
    body: JSON.stringify({
      model: target.model,
      messages,
      max_tokens: extra?.maxTokens ?? (deep ? 4096 : 2048),
      temperature: extra?.temperature ?? (json ? 0.3 : 0.7),
      ...(json ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!r.ok) throw new Error(`${target.label} answered ${r.status}`);
  const data = (await r.json()) as { choices?: { message?: { content?: string } }[] };
  const text = (data.choices?.[0]?.message?.content ?? "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  if (!text) throw new Error(`${target.label} sent an empty answer`);
  return text;
}

async function askBackups(
  prompt: string,
  json: boolean,
  env: NodeJS.ProcessEnv,
  fetchImpl: typeof fetch,
  deep: boolean,
  extra?: AiExtra,
): Promise<string | null> {
  for (const target of freeBackupTargets(env)) {
    try {
      return await askOpenAiTarget(target, prompt, json, fetchImpl, [], deep, extra);
    } catch { /* try next free provider */ }
  }
  if (hasCloudflareAi(env)) {
    return askCloudflare(prompt, json, env, fetchImpl, extra);
  }
  return null;
}

export async function askAi(
  prompt: string,
  json: boolean,
  env = process.env,
  fetchImpl: typeof fetch = fetch,
  pictures: { mime: string; data: string }[] = [],
  deep = false,
  extra?: AiExtra,
): Promise<string> {
  if (env.AI_PROVIDER === "ollama") {
    const messages: { role: string; content: string }[] = [];
    if (extra?.system) messages.push({ role: "system", content: extra.system });
    for (const m of extra?.history ?? []) {
      if (m.text.trim()) messages.push({ role: m.role, content: m.text });
    }
    messages.push({ role: "user", content: prompt });
    const r = await fetchImpl("http://127.0.0.1:11434/api/chat", {
      method: "POST",
      signal: AbortSignal.timeout(60_000),
      body: JSON.stringify({ model: env.AI_MODEL || "qwen2.5:1.5b", stream: false, ...(json ? { format: "json" } : {}), messages }),
    });
    if (!r.ok) throw new Error(`Ollama answered ${r.status}`);
    return String(((await r.json()) as { message?: { content?: string } }).message?.content ?? "");
  }

  if (env.AI_PROVIDER === "openai" && env.AI_API_KEY) {
    try {
      return await askOpenAiTarget(
        {
          label: env.AI_MODEL || "OpenAI",
          baseUrl: env.AI_BASE_URL || "https://api.openai.com/v1",
          apiKey: env.AI_API_KEY,
          model: env.AI_MODEL || (deep ? "gpt-4.1" : "gpt-4.1-mini"),
        },
        prompt,
        json,
        fetchImpl,
        pictures,
        deep,
        extra,
      );
    } catch (e) {
      if (!pictures.length) {
        const backup = await askBackups(prompt, json, env, fetchImpl, deep, extra);
        if (backup) return backup;
      }
      throw e;
    }
  }

  if (!env.AI_API_KEY) {
    const backup = await askBackups(prompt, json, env, fetchImpl, deep, extra);
    if (backup) return backup;
    throw new Error("No AI provider is configured");
  }

  // Gemini with thinking, system instruction, multi-turn history, and hedged fallbacks.
  // Live-benchmarked order: gemini-3-flash-preview is fast & strong with thinking,
  // gemini-3.8-flash adds maximum reasoning depth when available, and 3.5/3.1 flash-lite stay ultra-reliable.
  const models = deep
    ? [...new Set([env.AI_MODEL || "gemini-3-flash-preview", "gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.7-flash"])]
    : [...new Set([env.AI_MODEL || "gemini-3-flash-preview", "gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.1-flash-lite"])];
  const patience = deep ? 10_000 : pictures.length ? 9_000 : 5_000;
  const limit = deep || pictures.length ? 55_000 : 35_000;

  const contents = [
    ...(extra?.history ?? [])
      .filter((m) => m.text.trim())
      .map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.text }] })),
    {
      role: "user",
      parts: [{ text: prompt }, ...pictures.map((p) => ({ inline_data: { mime_type: p.mime, data: p.data } }))],
    },
  ];

  const baseGenConfig: Record<string, unknown> = {
    maxOutputTokens: extra?.maxTokens ?? (deep ? 4096 : 2048),
    temperature: extra?.temperature ?? (json ? 0.3 : 0.7),
    ...(json ? { responseMimeType: "application/json" } : {}),
  };
  const thinkingBudget = extra?.thinkingBudget ?? (deep ? 3072 : json ? 512 : 1024);

  const makeBody = (withThinking: boolean) => JSON.stringify({
    ...(extra?.system ? { systemInstruction: { parts: [{ text: extra.system }] } } : {}),
    contents,
    generationConfig: withThinking ? { ...baseGenConfig, thinkingConfig: { thinkingBudget } } : baseGenConfig,
  });

  const stop = new AbortController();
  const geminiPromise = new Promise<string>((resolve, reject) => {
    let started = 0, failed = 0, timer: ReturnType<typeof setTimeout> | undefined;
    const give = (outcome: () => void) => { clearTimeout(timer); clearTimeout(deadline); stop.abort(); outcome(); };
    const deadline = setTimeout(() => give(() => reject(new Error("The AI service did not respond in time"))), limit);
    const next = () => {
      clearTimeout(timer);
      if (started >= models.length) return;
      const name = models[started++];
      timer = setTimeout(next, patience);
      void (async () => {
        const call = (withThinking: boolean) =>
          fetchImpl(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(name)}:generateContent`, {
            method: "POST",
            signal: stop.signal,
            headers: { "content-type": "application/json", "x-goog-api-key": env.AI_API_KEY ?? "" },
            body: makeBody(withThinking),
          });
        let r = await call(thinkingBudget > 0);
        // Some models reject thinkingConfig with HTTP 400; retry cleanly without it.
        if (r.status === 400 && thinkingBudget > 0) r = await call(false);
        if (!r.ok) throw new Error(`The AI service answered ${r.status}`);
        const answer = (await r.json()) as {
          candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
        };
        const text = answer.candidates?.[0]?.content?.parts
          ?.filter((p) => !p.thought)
          .map((p) => p.text ?? "")
          .join("") ?? "";
        if (!text.trim()) throw new Error("The AI service sent an empty answer");
        give(() => resolve(text));
      })().catch((e: Error) => {
        if (stop.signal.aborted) return;
        if (++failed >= models.length) give(() => reject(e)); else next();
      });
    };
    next();
  });

  try {
    return await geminiPromise;
  } catch (e) {
    // If every Gemini model is unavailable/rate-limited, rotate across configured free backups (Groq, OpenRouter, Mistral, Cloudflare AI).
    if (!pictures.length) {
      const backup = await askBackups(prompt, json, env, fetchImpl, deep, extra);
      if (backup) return backup;
    }
    throw e;
  }
}
