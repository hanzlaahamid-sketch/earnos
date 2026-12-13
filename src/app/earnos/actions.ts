"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { checkPassword, createSession, destroySession, loginAllowed, loginFailed, requireOwner } from "@/lib/auth";
import { verifyGoogle, ownerEmail } from "@/lib/google";
import { refreshPpra } from "@/lib/refresh";
import { getDb, audit } from "@/lib/db";
import { save } from "@/lib/sync";
import { restoreChoices } from "@/lib/me";

export async function login(_: unknown, fd: FormData): Promise<{ error: string } | undefined> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (!loginAllowed(ip)) return { error: "Too many attempts. Try again in 15 minutes." };
  if (!checkPassword(String(fd.get("password") ?? ""))) { loginFailed(ip); audit("login_failed", { ip }); return { error: "Incorrect password, or private access is not configured (see README)." }; }
  await createSession(); audit("login_ok", { ip }, "owner");
  redirect("/");
}
export async function googleLogin(credential: string, next = ""): Promise<{ error: string }> {
  const email = await verifyGoogle(credential);
  if (!email) return { error: "Google could not confirm that sign-in. Try again." };
  await createSession(email);
  await restoreChoices(email);
  const back = next === "real-estate" ? "/real-estate" : null;
  if (email === ownerEmail()) audit("login_ok", { with: "google" }, "owner");
  redirect(back ?? "/");
}
export async function logout() { await destroySession(); redirect("/earnos/login"); }

export async function runRefresh(_: unknown, fd: FormData) {
  await requireOwner();
  const pages = Math.min(10, Math.max(1, Number(fd.get("pages") ?? 1)));
  const r = await refreshPpra("manual", { pages });
  await save();
  revalidatePath("/", "layout");
  return r;
}
export async function togglePause() {
  await requireOwner();
  getDb().prepare("UPDATE sources SET paused = 1 - paused WHERE id='ppra-active-tenders'").run();
  audit("source_pause_toggled", {}, "owner"); await save(); revalidatePath("/earnos/sources");
}
