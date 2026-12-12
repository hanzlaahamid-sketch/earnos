"use client";
/** Speech through the browser itself: no service of ours hears it. Chrome sends the audio to Google to transcribe it. */
interface Recognition { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null }

const engine = () => (typeof window === "undefined" ? undefined : ((window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: new () => Recognition }).webkitSpeechRecognition));
export const canListen = () => !!engine();
export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

/** Listens once. Calls `heard` as words arrive and `done` with the final sentence (empty when nothing was said). */
export function listen(lang: string, heard: (text: string) => void, done: (text: string, error?: string) => void) {
  const Engine = engine();
  if (!Engine) { done("", "This browser cannot listen. Try Chrome or Edge."); return () => {}; }
  const r = new Engine();
  r.lang = lang; r.interimResults = true; r.continuous = false;
  let final = "", failed = "";
  r.onresult = (e) => {
    const all = Array.from(e.results);
    heard(all.map((x) => x[0].transcript).join(" ").trim());
    final = all.filter((x) => x.isFinal).map((x) => x[0].transcript).join(" ").trim();
  };
  r.onerror = (e) => { failed = e.error === "not-allowed" ? "Allow the microphone for this site, then try again." : e.error === "no-speech" ? "" : `Could not listen (${e.error}).`; };
  r.onend = () => done(final, failed || undefined);
  r.start();
  return () => r.stop();
}

export function speak(text: string, lang: string, after?: () => void) {
  if (!canSpeak()) { after?.(); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\*\*/g, "").replace(/https?:\/\/\S+/g, "link").slice(0, 600));
  u.lang = lang;
  if (after) u.onend = after;
  window.speechSynthesis.speak(u);
}
export const hush = () => { if (canSpeak()) window.speechSynthesis.cancel(); };
