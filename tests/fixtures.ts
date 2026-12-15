import { PDFDocument, StandardFonts } from "pdf-lib";

export const HEADER = ["Date", "Description", "Amount"];
export const ROWS = [
  ["2026-11-01", "Coffee beans", "12.50"],
  ["2026-11-03", "Train ticket, return", "48.00"],
  ["2026-11-07", "Book \"Clean Code\"", "31.99"],
  ["2026-11-12", "Rent", "950.00"],
  ["2026-11-15", "Groceries", "64.20"],
  ["2026-11-20", "Phone bill", "29.00"],
];
const X = [60, 170, 420];

/** A two-page statement: title and footer outside the table, header repeated on page 2. */
export async function statementPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = [ROWS.slice(0, 3), ROWS.slice(3)];
  pages.forEach((rows, p) => {
    const page = doc.addPage([595, 842]);
    page.drawText("Monthly statement - Example Bank", { x: 60, y: 790, size: 16, font });
    [HEADER, ...rows].forEach((row, r) => {
      row.forEach((cell, c) => page.drawText(cell, { x: X[c], y: 720 - r * 22, size: 10, font }));
    });
    page.drawText(`Page ${p + 1} of 2`, { x: 260, y: 40, size: 9, font });
  });
  return doc.save();
}

/** Each row drawn as ONE text run in a monospaced font (common in generated reports). */
export async function oneRunPerRowPdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Courier);
  const page = doc.addPage([595, 842]);
  const lines = ["ID   NAME       QTY", "1    apple      10", "2    pear       7", "3    melon      120"];
  lines.forEach((l, r) => page.drawText(l, { x: 60, y: 760 - r * 16, size: 10, font }));
  return doc.save();
}
