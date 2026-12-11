import { ZONES } from "./zones.ts";

/** Country, city and coordinates come from the browser's time zone: no tracking, no permission prompt, no outside service. */
export interface Place { tz: string; country: string; name: string; city: string; lat: number; lon: number }

export const countryName = (cc: string) => { try { return new Intl.DisplayNames(["en"], { type: "region" }).of(cc) ?? cc; } catch { return cc; } };

export function placeFromTz(tz: string | undefined | null, override?: string): Place | null {
  let zone = tz && Object.hasOwn(ZONES, tz) ? tz : null;
  const cc = override && /^[A-Z]{2}$/.test(override) ? override : zone ? ZONES[zone][0] : null;
  if (!cc) return null;
  if (!zone || ZONES[zone][0] !== cc) zone = Object.keys(ZONES).find((k) => ZONES[k][0] === cc) ?? null;
  if (!zone) return null;
  const [, lat, lon] = ZONES[zone];
  return { tz: zone, country: cc, name: countryName(cc), city: zone.split("/").pop()!.replace(/_/g, " "), lat, lon };
}

const INFO = "AE:971:AED AF:93:AFN AR:54:ARS AT:43:EUR AU:61:AUD BD:880:BDT BE:32:EUR BG:359:BGN BH:973:BHD BR:55:BRL CA:1:CAD CH:41:CHF CL:56:CLP CN:86:CNY CO:57:COP CZ:420:CZK DE:49:EUR DK:45:DKK DZ:213:DZD EG:20:EGP ES:34:EUR ET:251:ETB FI:358:EUR FR:33:EUR GB:44:GBP GH:233:GHS GR:30:EUR HK:852:HKD HU:36:HUF ID:62:IDR IE:353:EUR IL:972:ILS IN:91:INR IQ:964:IQD IR:98:IRR IT:39:EUR JO:962:JOD JP:81:JPY KE:254:KES KR:82:KRW KW:965:KWD KZ:7:KZT LB:961:LBP LK:94:LKR MA:212:MAD MX:52:MXN MY:60:MYR NG:234:NGN NL:31:EUR NO:47:NOK NP:977:NPR NZ:64:NZD OM:968:OMR PE:51:PEN PH:63:PHP PK:92:PKR PL:48:PLN PT:351:EUR QA:974:QAR RO:40:RON RS:381:RSD RU:7:RUB RW:250:RWF SA:966:SAR SE:46:SEK SG:65:SGD TH:66:THB TN:216:TND TR:90:TRY TZ:255:TZS UA:380:UAH UG:256:UGX US:1:USD UZ:998:UZS VN:84:VND ZA:27:ZAR ZM:260:ZMW";
const TABLE = new Map(INFO.split(" ").map((x) => { const [cc, dial, cur] = x.split(":"); return [cc, { dial, cur }]; }));
export const dialCode = (cc?: string) => (cc && TABLE.get(cc)?.dial) || "";
export const currencyOf = (cc?: string) => (cc && TABLE.get(cc)?.cur) || "USD";

const REGION: Record<string, string[]> = { Asia: ["asia", "apac"], Europe: ["europe", "emea"], Africa: ["africa", "emea"], America: ["americas"], Australia: ["apac", "oceania"], Pacific: ["apac", "oceania"], Indian: ["apac"] };
const ALIAS: Record<string, string[]> = { US: ["usa", "united states"], GB: ["uk", "united kingdom"], AE: ["uae", "united arab emirates"] };
/** Does a remote job's stated location include people in this country? Unstated locations are shown. */
export function openTo(location: string | null | undefined, cc: string): boolean {
  const text = ` ${String(location ?? "").toLowerCase().replace(/[^a-z]+/g, " ")} `;
  if (!text.trim()) return true;
  const zone = Object.keys(ZONES).find((k) => ZONES[k][0] === cc) ?? "";
  const words = ["worldwide", "anywhere", "global", countryName(cc).toLowerCase(), ...(ALIAS[cc] ?? []), ...(REGION[zone.split("/")[0]] ?? [])];
  return words.some((w) => text.includes(` ${w} `));
}
