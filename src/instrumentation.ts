export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.VERCEL) await (await import("./lib/sync")).load(0);
  (await import("./lib/scheduler")).startScheduler();
}
