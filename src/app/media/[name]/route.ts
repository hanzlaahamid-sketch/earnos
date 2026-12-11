import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { NAME, TYPES, uploadDir } from "@/lib/uploads";
import { fetchUpload } from "@/lib/cloud";

/** Serves uploaded files. Byte ranges are supported so videos can be skipped through. */
export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const file = NAME.test(name) ? path.join(uploadDir(), name) : null;
  if (!file || (!fs.existsSync(file) && !(await fetchUpload(name, uploadDir())))) return new Response("Not found", { status: 404 });
  const size = fs.statSync(file).size;
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  let start = 0, end = size - 1;
  if (range && (range[1] || range[2])) {
    if (range[1]) { start = Number(range[1]); if (range[2]) end = Math.min(end, Number(range[2])); }
    else start = Math.max(0, size - Number(range[2]));
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
  }
  const body = Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream;
  return new Response(body, {
    status: range ? 206 : 200,
    headers: { "content-type": TYPES[name.split(".").pop() as keyof typeof TYPES], "content-length": String(end - start + 1), "accept-ranges": "bytes", "x-content-type-options": "nosniff", ...(range ? { "content-range": `bytes ${start}-${end}/${size}` } : {}) },
  });
}
