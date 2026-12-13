import { Photo } from "./Photo";
import { Slideshow } from "./Slideshow";
import type { Slide } from "@/lib/slides";

/** A picture, or several in turn, with the page title on it. */
export function Banner({ file, alt, title, sub, slides }: { file?: string; alt?: string; title: string; sub?: string; slides?: Slide[] }) {
  return (
    <header className="banner">
      {slides ? <Slideshow slides={slides} priority /> : <Photo file={file!} alt={alt ?? ""} priority />}
      <div className="banner-words"><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
    </header>
  );
}
