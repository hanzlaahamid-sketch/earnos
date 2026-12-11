/** npm run backup -> backups/hub-<timestamp>.db */
import path from "node:path";
import { backupDatabase, dbPath } from "../src/lib/backup.ts";

console.log(`Backup written to ${backupDatabase(dbPath(), path.join(process.cwd(), "backups"))}`);
