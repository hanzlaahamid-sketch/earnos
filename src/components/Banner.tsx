import { Photo } from "./Photo";

export function Banner({ file, alt, title, sub }: { file: string; alt: string; title: string; sub?: string }) {
  return (
    <header className="banner">
      <Photo file={file} alt={alt} priority />
      <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
    </header>
  );
}
