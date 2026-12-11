process.loadEnvFile(".env.local");
const t = process.env.VERCEL_OIDC_TOKEN;
if (!t) { console.log("no sign-in token from Vercel on this computer"); process.exit(0); }
const exp = JSON.parse(Buffer.from(t.split(".")[1], "base64url")).exp * 1000;
console.log("token", exp > Date.now() ? "valid" : "expired");
if (exp > Date.now()) {
  const r = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", { method: "POST", headers: { authorization: `Bearer ${t}`, "content-type": "application/json" }, body: JSON.stringify({ model: "google/gemini-3.1-flash-lite", messages: [{ role: "user", content: "Reply with the word ready" }], max_tokens: 20 }) });
  const j = await r.json();
  console.log(r.status, j.error ? `${j.error.type}: ${j.error.message}`.slice(0, 300) : j.choices?.[0]?.message?.content);
}
