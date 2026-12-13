/** Free things for a business: 3D models and pictures searched live, and good sites for everything else. */
import { openverseUrl, parseOpenverse } from "./library";

export interface Model { uid: string; name: string; by: string; thumb: string; page: string }

export function parseModels(json: string): Model[] {
  const results = (JSON.parse(json) as { results?: { uid?: string; name?: string; viewerUrl?: string; user?: { displayName?: string }; thumbnails?: { images?: { url?: string; width?: number }[] } }[] }).results ?? [];
  return results.flatMap((m) => {
    const thumbs = (m.thumbnails?.images ?? []).filter((t) => t.url?.startsWith("https://")).sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
    const thumb = (thumbs.find((t) => (t.width ?? 0) >= 400) ?? thumbs.at(-1))?.url;
    return m.uid && /^[a-f0-9]{32}$/.test(m.uid) && m.name && thumb && m.viewerUrl?.startsWith("https://sketchfab.com/") ? [{ uid: m.uid, name: m.name, by: m.user?.displayName ?? "", thumb, page: m.viewerUrl }] : [];
  });
}

const get = async (url: string) => { const r = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(String(r.status)); return r.text(); };

export async function models(q: string): Promise<Model[]> {
  const query = new URLSearchParams({ type: "models", q, downloadable: "true", restricted: "0", sort_by: "-likeCount", count: "24" });
  try { return parseModels(await get(`https://api.sketchfab.com/v3/search?${query}`)); } catch { return []; }
}
export async function pictures(q: string) {
  try { return parseOpenverse(await get(openverseUrl(q))); } catch { return []; }
}

export const SITES: [group: string, sites: [name: string, url: string, what: string][]][] = [
  ["3D models", [["Poly Haven", "https://polyhaven.com/models", "Free models, textures and skies, no credit needed"], ["Kenney", "https://kenney.nl/assets", "Thousands of game assets, public domain"], ["Poly Pizza", "https://poly.pizza", "Small, light models"], ["Sketchfab", "https://sketchfab.com/features/free-3d-models", "The largest library; check each licence"]]],
  ["Pictures and video", [["Unsplash", "https://unsplash.com", "Photographs"], ["Pexels", "https://www.pexels.com", "Photographs and video clips"], ["Pixabay", "https://pixabay.com", "Photos, video and illustrations"], ["Mixkit", "https://mixkit.co", "Video, music and templates"], ["Coverr", "https://coverr.co", "Background video"]]],
  ["Icons and illustrations", [["Lucide", "https://lucide.dev", "Clean line icons"], ["Tabler Icons", "https://tabler.io/icons", "Thousands of icons"], ["unDraw", "https://undraw.co", "Illustrations in any colour"], ["Humaaans", "https://www.humaaans.com", "Mix-and-match people"]]],
  ["Fonts and colour", [["Google Fonts", "https://fonts.google.com", "Free fonts for any use"], ["Fontshare", "https://www.fontshare.com", "Quality free fonts"], ["Coolors", "https://coolors.co", "Colour palettes"]]],
  ["Design and documents", [["Photopea", "https://www.photopea.com", "Photo editor in the browser"], ["Figma Community", "https://www.figma.com/community", "UI kits and templates"], ["Blender", "https://www.blender.org", "Make and edit 3D"], ["Penpot", "https://penpot.app", "Open-source design tool"], ["Excalidraw", "https://excalidraw.com", "Quick diagrams"]]],
  ["Sound", [["Freesound", "https://freesound.org", "Sound effects; check each licence"], ["Free Music Archive", "https://freemusicarchive.org", "Music by licence"]]],
  ["Code and learning", [["freeCodeCamp", "https://www.freecodecamp.org", "Learn to code"], ["shadcn/ui", "https://ui.shadcn.com", "Website parts to copy"], ["GitHub", "https://github.com/explore", "Open-source projects"], ["MDN", "https://developer.mozilla.org", "Web reference"]]],
  ["Run a business", [["Wave", "https://www.waveapps.com", "Invoices and books"], ["Google Business Profile", "https://business.google.com", "Appear on maps"], ["Canva", "https://www.canva.com", "Posters and posts; free plan"]]],
];
