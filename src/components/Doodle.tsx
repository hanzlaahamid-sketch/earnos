import { Gochi_Hand } from "next/font/google";

const hand = Gochi_Hand({ subsets: ["latin"], weight: "400" });
const Star = ({ className }: { className: string }) => <svg className={className} viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3c2 11 6 15 17 17-11 2-15 6-17 17-2-11-6-15-17-17 11-2 15-6 17-17Z" /></svg>;

/** A hand-drawn shout-out in the style of social story doodles. */
export function Doodle() {
  return (
    <section className={`doodle ${hand.className}`}>
      <Star className="d-star one" /><Star className="d-star two" />
      <svg className="d-heart" viewBox="0 0 40 36" aria-hidden="true"><path d="M20 33C6 23 2 16 4 9c3-8 13-8 16 0 3-9 15-8 16 1 1 8-6 15-16 23Z" /></svg>
      <p>
        <span className="d-hi">Main <em>Hanzla</em> hoon,</span>
        <span>ye website maine banayi hai!</span>
      </p>
      <svg className="d-line" viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true"><path d="M4 20C60 4 90 28 150 16S250 4 300 18s70 2 96-10" /></svg>
      <svg className="d-arrow" viewBox="0 0 80 80" aria-hidden="true"><path d="M6 12c30-6 56 14 52 46M44 46l14 14 12-18" /></svg>
    </section>
  );
}
