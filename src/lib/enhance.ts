/** Turns a plain request into the detailed description a picture model draws well from. */
import { askAi, aiName } from "./brain/ai";

export async function enhance(wanted: string, look: string, env = process.env, fetchImpl: typeof fetch = fetch): Promise<string> {
  const plain = `${wanted}, ${look}`;
  if (!aiName(env)) return plain;
  try {
    const out = await askAi(`You are an art director writing one prompt for a text-to-image model. Keep exactly the subject, names, numbers and any words to be written that were asked for, and do not add people, brands or text that were not. Add what a great photographer or designer would decide: composition, viewpoint and lens, light, materials and textures, colour mood, background, level of detail. One paragraph, under 90 words, no preamble, no quotation marks around the whole thing. Style asked for: ${look}. Request: ${JSON.stringify(wanted)}`, false, env, fetchImpl);
    const text = out.trim().replace(/^["']|["']$/g, "");
    return text.length > 20 ? text.slice(0, 900) : plain;
  } catch { return plain; }
}
