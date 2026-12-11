/** Stop the app, then: npm run restore -- backups/<file>.db */
import path from "node:path";
import { restoreDatabase, dbPath } from "../src/lib/backup.ts";

const file = process.argv[2];
if (!file) { console.error("Usage: npm run restore -- backups/<file>.db   (stop the app first)"); process.exit(1); }
const safety = restoreDatabase(path.resolve(file), dbPath(), path.join(process.cwd(), "backups"));
console.log(`Restored ${file}.${safety ? ` Previous data saved to ${safety}` : ""}`);
