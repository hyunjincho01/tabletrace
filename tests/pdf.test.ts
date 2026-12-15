import { describe, expect, it } from "vitest";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { buildTable, detectColumns, mergePages, toCSV, type Region } from "../src/extract";
import { pageWords, type PdfPage } from "../src/pdf-words";
import { HEADER, ROWS, oneRunPerRowPdf, statementPdf } from "./fixtures";

async function open(bytes: Uint8Array) {
  return getDocument({ data: bytes, verbosity: 0 }).promise;
}

describe("real PDFs", () => {
  it("extracts a two-page statement into one clean CSV", async () => {
    const doc = await open(await statementPdf());
    // Table area: below the title, above the footer (top-left origin, points).
    const region: Region = { x0: 40, x1: 560, top: 100, bottom: 780 };
    const first = await pageWords((await doc.getPage(1)) as unknown as PdfPage);
    const columns = detectColumns(first.words, region);
    expect(columns).toHaveLength(2);

    const pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const { words } = await pageWords((await doc.getPage(n)) as unknown as PdfPage);
      pages.push({ file: "statement.pdf", page: n, table: buildTable(words, region, columns) });
    }
    const rows = mergePages(pages, { addSource: false, dropRepeatedHeader: true });
    expect(rows).toEqual([HEADER, ...ROWS]);
    const csv = toCSV(rows, false);
    expect(csv).toContain('2026-11-03,"Train ticket, return",48.00');
    expect(csv).toContain('"Book ""Clean Code""",31.99');
  });

  it("splits rows that pdf.js returns as a single text run", async () => {
    const doc = await open(await oneRunPerRowPdf());
    const { words } = await pageWords((await doc.getPage(1)) as unknown as PdfPage);
    const columns = detectColumns(words, null);
    const table = buildTable(words, null, columns);
    expect(table.rows.map((r) => r.map((c) => c.text))).toEqual([
      ["ID", "NAME", "QTY"], ["1", "apple", "10"], ["2", "pear", "7"], ["3", "melon", "120"],
    ]);
  });
});

describe("Korean PDFs with non-embedded CID fonts", () => {
  it("reads Korean text when character maps are provided", async () => {
    const { readFileSync } = await import("node:fs");
    const data = new Uint8Array(readFileSync("tests/files/korean-cid.pdf"));
    const doc = await getDocument({
      data, verbosity: 0, cMapUrl: "node_modules/pdfjs-dist/cmaps/", cMapPacked: true,
    }).promise;
    const { words } = await pageWords((await doc.getPage(1)) as unknown as PdfPage);
    const region: Region = { x0: 40, x1: 560, top: 100, bottom: 780 };
    const table = buildTable(words, region, detectColumns(words, region));
    expect(table.rows.map((r) => r.map((c) => c.text))).toEqual([
      ["날짜", "적요", "금액"],
      ["2026-11-01", "커피 원두", "12,500"],
      ["2026-11-03", "기차표 왕복", "48,000"],
      ["2026-11-12", "월세", "950,000"],
    ]);
  });
});
