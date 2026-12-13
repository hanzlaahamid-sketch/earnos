/** Some sources encode text twice, leaving "&#38;" or "&amp;" for the reader to see. */
export const plain = (v: string) => v.replace(/&amp;/g, "&").replace(/&#(\d{2,5});/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&quot;/g, '"').replace(/&apos;|&#x27;/g, "'").replace(/&amp;/g, "&");
