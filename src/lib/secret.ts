import crypto from "node:crypto";

/** Signs sign-in cookies. Online it is derived from the database's secret, so there is one less thing to type. */
export function sessionSecret(env = process.env): string {
  if (env.EARNOS_SESSION_SECRET) return env.EARNOS_SESSION_SECRET;
  const base = env.SUPABASE_JWT_SECRET || env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY;
  return base ? crypto.createHmac("sha256", base).update("earnos-session").digest("hex") : "";
}
