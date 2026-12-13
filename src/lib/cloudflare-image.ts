/** Pictures from Cloudflare Workers AI, on the owner's own free daily allowance. Optional. */
export const DAILY_PICTURES = 50;
export const fastPictures = (env = process.env) => !!env.CF_ACCOUNT_ID && !!env.CF_API_TOKEN;
export const SIZES: [name: string, width: number, height: number][] = [["Square", 1024, 1024], ["Wide", 1344, 768], ["Tall", 768, 1344]];

class Stop extends Error {}

/** FLUX.2 klein draws much better and follows the words closely; the older quick model stands in if it cannot. */
export async function makePicture(prompt: string, env = process.env, fetchImpl: typeof fetch = fetch, shape = 0): Promise<string> {
  if (!/^[a-f0-9]{32}$/i.test(env.CF_ACCOUNT_ID ?? "")) throw new Error("The Cloudflare account ID should be 32 letters and numbers");
  const [, width, height] = SIZES[shape] ?? SIZES[0];
  async function run(model: string, init: { body: BodyInit; headers?: Record<string, string> }) {
    const r = await fetchImpl(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/${model}`, {
      method: "POST", signal: AbortSignal.timeout(60_000), body: init.body, headers: { ...init.headers, authorization: `Bearer ${env.CF_API_TOKEN}` },
    });
    if (r.status === 429) throw new Stop("Cloudflare's free allowance for today is used up. It resets at 5 am Pakistan time.");
    if (r.status === 401 || r.status === 403) throw new Stop("Cloudflare did not accept the token");
    const body = (await r.json().catch(() => ({}))) as { result?: { image?: string }; errors?: { message?: string }[] };
    if (!r.ok || !body.result?.image) throw new Error(body.errors?.[0]?.message?.slice(0, 200) || `Cloudflare answered ${r.status}`);
    return body.result.image;
  }
  const form = new FormData();
  form.set("prompt", prompt.slice(0, 1500)); form.set("width", String(width)); form.set("height", String(height));
  try { return await run("flux-2-klein-4b", { body: form }); }
  catch (e) {
    if (e instanceof Stop) throw e;
    console.error("Picture model:", (e as Error).message);
    return run("flux-1-schnell", { body: JSON.stringify({ prompt: prompt.slice(0, 1000), steps: 8 }), headers: { "content-type": "application/json" } });
  }
}
