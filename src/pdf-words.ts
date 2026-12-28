import { dropDuplicateWords, type Word } from "./extract";

// Minimal shapes of the pdf.js objects we use, so this file works with both the
// browser build and the Node "legacy" build in tests.
interface TextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
}
interface Viewport {
  width: number;
  height: number;
  convertToViewportPoint(x: number, y: number): number[];
}
export interface PdfPage {
  getViewport(opts: { scale: number }): Viewport;
  getTextContent(): Promise<{ items: unknown[] }>;
}

/**
 * Reads the words on a page in PDF points, origin top-left.
 * pdf.js often returns a whole phrase (or a whole row) as one item; we split it on
 * spaces and estimate each word's position from its share of the characters.
 */
export async function pageWords(page: PdfPage): Promise<{ words: Word[]; width: number; height: number }> {
  const viewport = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const words: Word[] = [];
  for (const raw of content.items) {
    const item = raw as TextItem;
    if (typeof item.str !== "string" || !item.str.trim()) continue;
    const [, , c, d, e, f] = item.transform;
    const fontHeight = item.height || Math.hypot(c, d);
    const [x, y] = viewport.convertToViewportPoint(e, f);
    const top = y - fontHeight;
    const bottom = y + fontHeight * 0.2;
    const charWidth = item.str.length ? item.width / item.str.length : 0;
    const re = /\S+/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(item.str))) {
      words.push({
        text: m[0],
        x0: x + m.index * charWidth,
        x1: x + (m.index + m[0].length) * charWidth,
        top,
        bottom,
      });
    }
  }
  return { words: dropDuplicateWords(words), width: viewport.width, height: viewport.height };
}
