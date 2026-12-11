/** The big question and one box. The sky behind it follows the sun (see globals.css). */
export function Hero({ title, sub, action, placeholder }: { title: string; sub: string; action: string; placeholder: string }) {
  return (
    <section className="hero">
      <div className="sky" aria-hidden="true" />
      <h1>{title}</h1>
      <p>{sub}</p>
      <form className="ask" action={action} role="search">
        <input name="q" aria-label="Search" placeholder={placeholder} />
        <button>{action === "/earnos/brain" ? "Tell the brain" : "Search"}</button>
      </form>
    </section>
  );
}
