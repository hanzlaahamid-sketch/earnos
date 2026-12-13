import { CommandBar } from "./CommandBar";

/** The top of the signed-in homepage: one question and one bar that acts on the answer. */
export function Atlas({ title, sub, owner }: { title: string; sub: string; owner: boolean }) {
  return (
    <section className="atlas" aria-labelledby="atlas-title">
      <h1 id="atlas-title">{title}</h1>
      <p className="atlas-sub">{sub}</p>
      <CommandBar owner={owner} />
    </section>
  );
}
