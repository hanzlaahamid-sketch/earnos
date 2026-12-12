import "server-only";
import { getDb, closeDb } from "./db";
import { pull, push, keepDaily } from "./cloud";
import { uploadDir } from "./uploads";

/** Call `load` before reading the owner's data and `save` after changing it. Both do nothing on the owner's computer. */
export const load = (maxAgeMs?: number) => pull(closeDb, maxAgeMs);
export const save = (onlyIfUnchanged = false) => push((to) => { getDb().prepare("VACUUM INTO ?").run(to); }, uploadDir(), onlyIfUnchanged);
export const backupDaily = () => keepDaily((to) => { getDb().prepare("VACUUM INTO ?").run(to); });
