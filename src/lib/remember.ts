/** A visitor's own choice, kept as a cookie in their browser for a year. An empty value forgets it. */
export const remember = (name: "earnos_trade" | "earnos_city", value: string) => {
  document.cookie = `${name}=${encodeURIComponent(value)};path=/;max-age=${value ? 31_536_000 : 0};samesite=lax`;
};
