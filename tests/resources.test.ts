import { describe, it, expect } from "vitest";
import { parseModels, SITES } from "../src/lib/resources";

describe("free resources", () => {
  it("keeps only models with a proper id, picture and Sketchfab page", () => {
    const uid = "a".repeat(32), good = { uid, name: "Chair", viewerUrl: "https://sketchfab.com/3d-models/chair-" + uid, user: { displayName: "Sam" }, thumbnails: { images: [{ url: "https://media.sketchfab.com/s.jpg", width: 100 }, { url: "https://media.sketchfab.com/m.jpg", width: 640 }] } };
    const got = parseModels(JSON.stringify({ results: [good, { ...good, uid: "../x" }, { ...good, viewerUrl: "https://evil.test/" }, { ...good, thumbnails: { images: [] } }] }));
    expect(got).toEqual([{ uid, name: "Chair", by: "Sam", thumb: "https://media.sketchfab.com/m.jpg", page: good.viewerUrl }]);
  });
  it("links only to secure sites, each once", () => {
    const urls = SITES.flatMap(([, s]) => s.map(([, url]) => url));
    expect(urls.every((u) => u.startsWith("https://"))).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
