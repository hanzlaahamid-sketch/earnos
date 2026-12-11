/** Which look a visitor gets. The US has its own; a cookie lets anyone preview it or switch back. */
export type Zone = "us" | "home";
export const zoneFor = (country: string | undefined, chosen: string | undefined): Zone => (chosen === "us" || chosen === "home" ? chosen : country === "US" ? "us" : "home");
