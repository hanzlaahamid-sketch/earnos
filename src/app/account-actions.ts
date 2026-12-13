"use server";
/** What anyone may do to their own account. Every value is checked again in the library it goes to. */
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSession, signedInEmail, isOwner } from "@/lib/auth";
import { signIn, signUp } from "@/lib/accounts";
import { restoreChoices, keepChoices } from "@/lib/me";
import { saveProfile, profileOf, personId } from "@/lib/inbox";
import { enquire } from "@/lib/invest";

export type Said = { ok: boolean; message: string } | undefined;
const ip = async () => (await headers()).get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
const why = (e: unknown): Said => ({ ok: false, message: (e as Error).message });

export async function useUsername(_: Said, fd: FormData): Promise<Said> {
  let email: string;
  try {
    const make = fd.get("step") === "create";
    email = await (make ? signUp : signIn)(fd.get("username"), fd.get("password"), await ip());
  } catch (e) { return why(e); }
  await createSession(email);
  await restoreChoices(email);
  redirect("/");
}

/** The short welcome: a name, a kind of work and a city. */
export async function saveMe(_: Said, fd: FormData): Promise<Said> {
  const owner = await isOwner(), email = await signedInEmail();
  if (!owner && !email) return { ok: false, message: "Sign in first" };
  try {
    const name = String(fd.get("name") ?? "").trim();
    if (name && email && !owner) {
      const had = await profileOf(personId(email));
      await saveProfile(personId(email), { ...had, name });
    }
    await keepChoices(email ?? "", String(fd.get("trade") ?? ""), String(fd.get("city") ?? ""));
  } catch (e) { return why(e); }
  revalidatePath("/");
  return { ok: true, message: "Done. Your page is set up." };
}

export async function askToInvest(_: Said, fd: FormData): Promise<Said> {
  // a field people never see: anything typed there came from a program
  if (fd.get("website")) return { ok: true, message: "Thank you." };
  try { await enquire({ name: fd.get("name"), contact: fd.get("contact"), message: fd.get("message") }, await ip()); }
  catch (e) { return why(e); }
  return { ok: true, message: "Thank you. Your details are with us and we will be in touch." };
}
