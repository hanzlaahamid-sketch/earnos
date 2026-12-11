import fs from "node:fs";
import path from "node:path";
import Image from "next/image";

/** Renders nothing if the file is absent, so a missing picture never shows as a broken image. Originals are 3840×2160; Next serves a size to fit the screen. */
export function Photo({ file, alt, priority }: { file: string; alt: string; priority?: boolean }) {
  if (!fs.existsSync(path.join(process.cwd(), "public", "images", file))) return null;
  return <Image className="photo" src={`/images/${file}`} alt={alt} width={3840} height={2160} sizes="(max-width: 1120px) 100vw, 1040px" quality={90} priority={priority} />;
}
