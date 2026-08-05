import { readFile } from "node:fs/promises";
import { join } from "node:path";

const FONT_DIR = join(process.cwd(), "assets", "og", "fonts");

export async function loadOgFonts() {
  const [outfit400, outfit600, outfit700, outfit800, mclaren400] = await Promise.all([
    readFile(join(FONT_DIR, "outfit-400.ttf")),
    readFile(join(FONT_DIR, "outfit-600.ttf")),
    readFile(join(FONT_DIR, "outfit-700.ttf")),
    readFile(join(FONT_DIR, "outfit-800.ttf")),
    readFile(join(FONT_DIR, "mclaren-400.ttf")),
  ]);

  return [
    { name: "Outfit", data: outfit400, weight: 400 as const, style: "normal" as const },
    { name: "Outfit", data: outfit600, weight: 600 as const, style: "normal" as const },
    { name: "Outfit", data: outfit700, weight: 700 as const, style: "normal" as const },
    { name: "Outfit", data: outfit800, weight: 800 as const, style: "normal" as const },
    { name: "McLaren", data: mclaren400, weight: 400 as const, style: "normal" as const },
  ];
}
