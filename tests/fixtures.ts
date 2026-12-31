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

/**
 * Page 1 has an address block above the table; page 2's table starts higher and is longer.
 * One description wraps onto a second line.
 */
export async function shiftedTablePdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const draw = (page: ReturnType<typeof doc.addPage>, rows: string[][], y0: number) =>
    rows.forEach((row, r) => row.forEach((cell, c) => cell && page.drawText(cell, { x: X[c], y: y0 - r * 20, size: 10, font })));

  const p1 = doc.addPage([595, 842]);
  p1.drawText("Example Bank", { x: 60, y: 800, size: 18, font });
  ["Jane Doe", "12 Sample Street", "Springfield 12345", "Account 000-111-222"].forEach((t, i) =>
    p1.drawText(t, { x: 60, y: 760 - i * 14, size: 10, font }));
  draw(p1, [HEADER, ROWS[0], ["", "including delivery", ""], ROWS[1]], 640);
  p1.drawText("Page 1 of 2", { x: 260, y: 40, size: 9, font });

  const p2 = doc.addPage([595, 842]);
  draw(p2, [HEADER, ...ROWS.slice(2)], 790);
  p2.drawText("Page 2 of 2", { x: 260, y: 40, size: 9, font });
  return doc.save();
}

/** An invoice: items, then Subtotal / VAT / Total rows that only fill the label and amount columns. */
export async function invoicePdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595, 842]);
  const rows = [
    ["Item", "Description", "Amount"],
    ["1", "Coffee beans", "12.50"],
    ["2", "Train ticket", "48.00"],
    ["3", "Groceries", "64.20"],
    ["Subtotal", "", "124.70"],
    ["VAT 10%", "", "12.47"],
    ["Total", "", "137.17"],
  ];
  rows.forEach((row, r) => row.forEach((cell, c) => cell && page.drawText(cell, { x: X[c], y: 700 - r * 22, size: 10, font })));
  return doc.save();
}
