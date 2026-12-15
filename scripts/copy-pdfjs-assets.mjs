// Copies pdf.js character maps and standard fonts into public/ so that PDFs
// using CJK (Korean, Japanese, Chinese) fonts without embedded text maps can be read.
import { copyFileSync, cpSync, mkdirSync } from "node:fs";

for (const dir of ["cmaps", "standard_fonts"]) {
  mkdirSync(`public/${dir}`, { recursive: true });
  cpSync(`node_modules/pdfjs-dist/${dir}`, `public/${dir}`, { recursive: true });
}

mkdirSync("public/third-party", { recursive: true });
copyFileSync("node_modules/pdfjs-dist/LICENSE", "public/third-party/pdfjs-LICENSE.txt");
