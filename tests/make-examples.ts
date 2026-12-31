// Writes the sample PDFs used in tests to examples/ so you can try the app by hand.
import { mkdirSync, writeFileSync } from "node:fs";

mkdirSync("examples", { recursive: true });
import { invoicePdf, oneRunPerRowPdf, shiftedTablePdf, statementPdf } from "./fixtures.ts";

writeFileSync("examples/statement.pdf", await statementPdf());
writeFileSync("examples/report-monospace.pdf", await oneRunPerRowPdf());
writeFileSync("examples/statement-two-pages.pdf", await shiftedTablePdf());
writeFileSync("examples/invoice.pdf", await invoicePdf());
console.log("Wrote sample PDFs to examples/");
