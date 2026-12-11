import "server-only";
import { cookies } from "next/headers";
import { getDb } from "./db";
import { getSettings } from "./settings";
import { placeFromTz } from "./geo/place";

/** The country chosen in Settings wins; otherwise the visitor's browser time zone. */
export async function getPlace() {
  const tz = (await cookies()).get("tz")?.value;
  return placeFromTz(tz && decodeURIComponent(tz), getSettings(getDb()).country || undefined);
}
