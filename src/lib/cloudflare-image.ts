/** Fast pictures from Cloudflare Workers AI, on the owner's own free daily allowance. Optional. */
export const DAILY_PICTURES = 50;
export const fastPictures = (env = process.env) => !!env.CF_ACCOUNT_ID && !!env.CF_API_TOKEN;

export async function makePicture(prompt: string, env = process.env, fetchImpl: typeof fetch = fetch): Promise<string> {
  if (!/^[a-f0-9]{32}$/i.test(env.CF_ACCOUNT_ID ?? "")) throw new Error("The Cloudflare account ID should be 32 letters and numbers");
  const r = await fetchImpl(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`, {
    method: "POST", signal: AbortSignal.timeout(60_000), headers: { "content-type": "application/json", authorization: `Bearer ${env.CF_API_TOKEN}` },
    body: JSON.stringify({ prompt: prompt.slice(0, 1000), steps: 4 }),
  });
  if (r.status === 429) throw new Error("Cloudflare's free allowance for today is used up. It resets at 5 am Pakistan time.");
  if (r.status === 401 || r.status === 403) throw new Error("Cloudflare did not accept the token");
  const body = (await r.json().catch(() => ({}))) as { result?: { image?: string }; errors?: { message?: string }[] };
  if (!r.ok || !body.result?.image) throw new Error(body.errors?.[0]?.message?.slice(0, 200) || `Cloudflare answered ${r.status}`);
  return body.result.image;
}
