"use client";
import { useRef, useState } from "react";
import Script from "next/script";
import { googleLogin } from "@/app/earnos/actions";

interface Gsi { initialize(o: { client_id: string; callback: (r: { credential: string }) => void }): void; renderButton(el: HTMLElement, o: Record<string, string | number>): void }

export function GoogleButton({ clientId, next }: { clientId: string; next?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const ready = () => {
    const gsi = (window as unknown as { google?: { accounts: { id: Gsi } } }).google?.accounts.id;
    if (!gsi || !box.current) return;
    gsi.initialize({ client_id: clientId, callback: async (r) => { const out = await googleLogin(r.credential, next); if (out?.error) setError(out.error); } });
    gsi.renderButton(box.current, { theme: "outline", size: "large", shape: "pill", width: 300, text: "signin_with" });
  };
  return (<>
    <Script src="https://accounts.google.com/gsi/client" onReady={ready} />
    {/* Google draws this in a frame, which browsers back with white unless the scheme matches */}
    <div ref={box} style={{ minHeight: 44, colorScheme: "light" }} />
    {error && <p role="alert" className="msg bad">{error}</p>}
  </>);
}
