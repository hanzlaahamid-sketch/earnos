/** Takes email addresses and longer numbers (phones, amounts, cards) out of a sentence. Names stay, so people are shown the text first. */
export const scrub = (text: string) => text.replace(/\s+/g, " ").replace(/\S+@\S+/g, "[email]").replace(/\+?\d(?:[\s().-]*\d){2,}/g, "[number]");
