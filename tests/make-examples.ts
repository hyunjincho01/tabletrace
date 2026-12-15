// Writes the sample PDFs used in tests to examples/ so you can try the app by hand.
import { writeFileSync } from "node:fs";
import { oneRunPerRowPdf, statementPdf } from "./fixtures.ts";

writeFileSync("examples/statement.pdf", await statementPdf());
writeFileSync("examples/report-monospace.pdf", await oneRunPerRowPdf());
console.log("Wrote examples/statement.pdf and examples/report-monospace.pdf");
