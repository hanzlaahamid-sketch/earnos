import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { isOwner } from "@/lib/auth";
import { getDb, audit } from "@/lib/db";

export const dynamic = "force-dynamic";

/** The owner's whole database as one file, to keep somewhere safe. Uploaded pictures are not inside it. */
export async function GET() {
  if (!(await isOwner())) return new Response("Sign in first", { status: 401 });
  const copy = path.join(os.tmpdir(), `earnos-download-${Date.now()}.db`);
  try {
    getDb().prepare("VACUUM INTO ?").run(copy);
    audit("backup_downloaded", {}, "owner");
    return new Response(new Uint8Array(fs.readFileSync(copy)), { headers: { "content-type": "application/octet-stream", "content-disposition": `attachment; filename="earnos-${new Date().toISOString().slice(0, 10)}.db"`, "cache-control": "no-store" } });
  } finally { fs.rmSync(copy, { force: true }); }
}
