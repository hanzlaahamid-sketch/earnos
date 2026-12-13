/** Videos a visitor liked or kept for later, in their own browser. */
export interface Kept { id: string; title: string; channel: string; channelId: string; published: string; short: boolean; views: number }
type Shelf = "liked" | "saved";

export const readShelf = (shelf: Shelf): Kept[] => { try { const v = JSON.parse(localStorage.getItem(`earnos:clips-${shelf}`) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
export const toggled = (list: Kept[], v: Kept) => (list.some((x) => x.id === v.id) ? list.filter((x) => x.id !== v.id) : [v, ...list].slice(0, 100));
export function toggleShelf(shelf: Shelf, v: Kept) {
  const next = toggled(readShelf(shelf), v);
  try { localStorage.setItem(`earnos:clips-${shelf}`, JSON.stringify(next)); } catch { /* private window */ }
  return next;
}
