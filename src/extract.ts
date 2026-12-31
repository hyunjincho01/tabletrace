// Core table logic. Pure functions, no DOM and no pdf.js, so it is easy to test.
// Coordinates are PDF points with the origin at the top-left of the page.

export interface Word {
  text: string;
  x0: number;
  x1: number;
  top: number;
  bottom: number;
}

export interface Region {
  x0: number;
  top: number;
  x1: number;
  bottom: number;
}

export type CellFlag = "split" | "sparse-row";

export interface Cell {
  text: string;
  /** Indexes into the word list passed to buildTable. */
  words: number[];
  flags: CellFlag[];
}

export interface Table {
  rows: Cell[][];
  columnCount: number;
}

const centerX = (w: Word) => (w.x0 + w.x1) / 2;
const centerY = (w: Word) => (w.top + w.bottom) / 2;

/**
 * Some PDFs fake bold text by printing the same word twice at almost the same spot.
 * Keep one copy so the text doesn't come out doubled ("May May").
 */
export function dropDuplicateWords(words: Word[]): Word[] {
  const kept: Word[] = [];
  for (const w of words) {
    const dup = kept.some((k) => k.text === w.text && Math.abs(k.x0 - w.x0) < 1.5 && Math.abs(k.top - w.top) < 1.5);
    if (!dup) kept.push(w);
  }
  return kept;
}

export function inRegion(w: Word, region: Region | null): boolean {
  if (!region) return true;
  const cx = centerX(w);
  const cy = centerY(w);
  return cx >= region.x0 && cx <= region.x1 && cy >= region.top && cy <= region.bottom;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Groups word indexes into rows, top to bottom. Each row is sorted left to right. */
export function groupRows(words: Word[], indexes: number[]): number[][] {
  if (indexes.length === 0) return [];
  const sorted = [...indexes].sort((a, b) => centerY(words[a]) - centerY(words[b]));
  const tolerance = Math.max(1, median(sorted.map((i) => words[i].bottom - words[i].top)) * 0.5);
  const rows: number[][] = [];
  let current: number[] = [];
  let currentCenter = 0;
  for (const i of sorted) {
    const cy = centerY(words[i]);
    if (current.length > 0 && Math.abs(cy - currentCenter) > tolerance) {
      rows.push(current);
      current = [];
    }
    current.push(i);
    currentCenter = current.reduce((sum, j) => sum + centerY(words[j]), 0) / current.length;
  }
  if (current.length > 0) rows.push(current);
  return rows.map((r) => r.sort((a, b) => words[a].x0 - words[b].x0));
}

/**
 * True when a row reads like a sentence (a title, a footer, a wrapped line):
 * its words are only separated by normal spaces, never by a wider gap.
 * Such rows don't tell us where the columns are.
 */
export function isProse(words: Word[], row: number[], wideGap = 8): boolean {
  for (let k = 1; k < row.length; k++) {
    if (words[row[k]].x0 - words[row[k - 1]].x1 >= wideGap) return false;
  }
  return true;
}

/**
 * Guesses column boundaries from vertical gaps that no table row crosses.
 * Titles, footers and other sentence-like rows are ignored, and with ten or more
 * rows one row in ten may still cross a gap.
 */
export function detectColumns(words: Word[], region: Region | null): number[] {
  const idx = words.map((_, i) => i).filter((i) => inRegion(words[i], region));
  if (idx.length === 0) return [];
  // Word positions inside a text run are estimated, so a normal space can look a few points wide.
  // A column gap must be clearly wider than that: at least 60% of the text height.
  const minGap = Math.max(4, 0.6 * median(idx.map((i) => words[i].bottom - words[i].top)));
  const all = groupRows(words, idx);
  const tableRows = all.filter((r) => !isProse(words, r));
  const rows = tableRows.length >= 2 ? tableRows : all;
  const used = rows.flat();
  const left = Math.floor(Math.min(...used.map((i) => words[i].x0)));
  const right = Math.ceil(Math.max(...used.map((i) => words[i].x1)));
  const width = right - left;
  if (width <= 0) return [];

  const coverage = new Array<number>(width).fill(0);
  for (const row of rows) {
    const covered = new Uint8Array(width);
    for (const i of row) {
      const a = Math.max(0, Math.floor(words[i].x0) - left);
      const b = Math.min(width, Math.ceil(words[i].x1) - left);
      for (let x = a; x < b; x++) covered[x] = 1;
    }
    for (let x = 0; x < width; x++) coverage[x] += covered[x];
  }

  const allowed = Math.floor(rows.length * 0.1);
  const lines: number[] = [];
  let start = -1;
  for (let x = 0; x <= width; x++) {
    const open = x < width && coverage[x] <= allowed;
    if (open && start < 0) start = x;
    if (!open && start >= 0) {
      // Only gaps with content on both sides separate columns.
      if (x - start >= minGap && start > 0 && x < width) lines.push(left + (start + x) / 2);
      start = -1;
    }
  }
  return lines;
}

function columnOf(x: number, lines: number[]): number {
  let c = 0;
  while (c < lines.length && x > lines[c]) c++;
  return c;
}

/** Builds a table for one page from its words, an optional area and column lines. */
export function buildTable(words: Word[], region: Region | null, columnLines: number[]): Table {
  const lines = [...columnLines].sort((a, b) => a - b);
  const columnCount = lines.length + 1;
  const idx = words.map((_, i) => i).filter((i) => inRegion(words[i], region));
  const rows = groupRows(words, idx).map((row) => {
    const cells: Cell[] = Array.from({ length: columnCount }, () => ({ text: "", words: [], flags: [] }));
    for (const i of row) {
      const w = words[i];
      const cell = cells[columnOf(centerX(w), lines)];
      cell.words.push(i);
      cell.text = cell.text ? `${cell.text} ${w.text}` : w.text;
      if (lines.some((l) => w.x0 < l - 1 && w.x1 > l + 1) && !cell.flags.includes("split")) {
        cell.flags.push("split");
      }
    }
    return cells;
  });

  // A row with far fewer filled cells than usual is often a wrapped line or a subtotal.
  const filled = rows.map((r) => r.filter((c) => c.text).length);
  const typical = median(filled);
  rows.forEach((r, k) => {
    if (columnCount > 1 && filled[k] > 0 && filled[k] <= typical / 2) {
      r.forEach((c) => c.text && c.flags.push("sparse-row"));
    }
  });
  return { rows, columnCount };
}

/**
 * Finds table-like blocks on a page, largest first. A block is a run of rows that fill two or
 * more columns. Titles, notes and page numbers are left out. A single short row inside a run
 * (a wrapped line, a subtotal) does not end it, but a large vertical gap does: a page header
 * or footer laid out in two columns is not part of the table below it.
 */
export function findTableBlocks(words: Word[]): Region[] {
  const columns = detectColumns(words, null);
  if (columns.length === 0) return [];
  const { rows } = buildTable(words, null, columns);
  const filled = rows.map((r) => r.filter((c) => c.text).length);
  const rowWords = rows.map((r) => r.flatMap((c) => c.words).sort((a, b) => words[a].x0 - words[b].x0));
  const prose = rowWords.map((r) => isProse(words, r));
  const multi = filled.filter((n, k) => n >= 2 && !prose[k]);
  if (multi.length < 2) return [];
  const typical = median(multi);
  const tabular = filled.map((n, k) => !prose[k] && n >= Math.max(2, Math.ceil(typical / 2)));

  const top = (k: number) => Math.min(...rowWords[k].map((i) => words[i].top));
  const bottom = (k: number) => Math.max(...rowWords[k].map((i) => words[i].bottom));
  const height = median(rowWords.flat().map((i) => words[i].bottom - words[i].top));
  // Space between consecutive rows; a gap far larger than the usual one separates blocks.
  const gaps = rows.slice(1).map((_, k) => top(k + 1) - bottom(k));
  const usual = median(gaps.filter((g, k) => tabular[k] && tabular[k + 1]));
  const breakGap = Math.max(usual * 2.5, height * 1.5);
  const farFromPrevious = (k: number) => k > 0 && gaps[k - 1] > breakGap;

  const runs: [number, number][] = [];
  let start = -1;
  for (let i = 0; i <= rows.length; i++) {
    if (start >= 0 && i < rows.length && farFromPrevious(i)) {
      runs.push([start, i - 1]);
      start = -1;
    }
    // One short row between table rows stays inside the run.
    const inRun = i < rows.length && (tabular[i] || (start >= 0 && tabular[i - 1] && tabular[i + 1] === true));
    if (inRun && start < 0) start = i;
    if (!inRun && start >= 0) {
      runs.push([start, i - 1]);
      start = -1;
    }
  }

  const pad = 2;
  return runs
    .map(([a, b]) => {
      while (b > a && !tabular[b]) b--;
      return [a, b] as [number, number];
    })
    .filter(([a, b]) => b > a)
    // Two or three columns of running text (an article, a contract) are a page layout, not a table.
    .filter(([a, b]) => {
      const cells = rows.slice(a, b + 1).flat().filter((c) => c.text);
      return !(columns.length <= 2 && median(cells.map((c) => c.words.length)) >= 5);
    })
    .sort((p, q) => q[1] - q[0] - (p[1] - p[0]))
    .map(([a, b]) => {
      const used = rowWords.slice(a, b + 1).flat().map((i) => words[i]);
      return {
        x0: Math.min(...used.map((w) => w.x0)) - pad,
        x1: Math.max(...used.map((w) => w.x1)) + pad,
        top: Math.min(...used.map((w) => w.top)) - pad,
        bottom: Math.max(...used.map((w) => w.bottom)) + pad,
      };
    });
}

/** The largest table on the page, or null when none is found. */
export function suggestRegion(words: Word[]): Region | null {
  return findTableBlocks(words)[0] ?? null;
}

/**
 * Appends each wrapped line (a row flagged "sparse-row") to the row above it, in the same column.
 * A flagged row at the top of the table has nothing above it and stays as it is.
 */
export function joinWrappedRows(table: Table): Table {
  const rows: Cell[][] = [];
  for (const row of table.rows) {
    const wrapped = row.some((c) => c.text) && row.every((c) => !c.text || c.flags.includes("sparse-row"));
    const above = rows[rows.length - 1];
    if (!wrapped || !above) {
      rows.push(row);
      continue;
    }
    rows[rows.length - 1] = above.map((cell, c) => {
      const extra = row[c];
      if (!extra?.text) return cell;
      return { text: cell.text ? `${cell.text} ${extra.text}` : extra.text, words: [...cell.words, ...extra.words], flags: [...new Set([...cell.flags, "sparse-row" as const])] };
    });
  }
  return { rows, columnCount: table.columnCount };
}

const TOTAL_LABEL = /^(?:(?:sub\s?total|total|vat|tax)(?![\p{L}\p{N}])|합계|소계|총계|부가세)/iu;

/** True when the first filled cell starts with Total, Subtotal, VAT, Tax, 합계, 소계, 총계 or 부가세. */
export function isTotalRow(row: Cell[]): boolean {
  const first = row.find((c) => c.text.trim() !== "");
  return !!first && TOTAL_LABEL.test(first.text.trim());
}

/** Removes total rows (see isTotalRow), except the first row of the table, which may be a header such as "Tax | Rate". Run before joining wrapped lines so a total is not appended to the row above. */
export function dropTotalRows(table: Table): Table {
  return { rows: table.rows.filter((r, i) => i === 0 || !isTotalRow(r)), columnCount: table.columnCount };
}

export interface PageResult {
  file: string;
  page: number;
  table: Table;
}

export interface MergeOptions {
  addSource: boolean;
  dropRepeatedHeader: boolean;
  /** Join wrapped lines to the row above. Off when left out. */
  joinWrapped?: boolean;
  /** Leave out total rows. Off when left out. */
  dropTotals?: boolean;
}

const rowKey = (cells: string[]) => cells.map((c) => c.trim().toLowerCase()).join("\u0001");

/** Merges per-page tables into plain string rows ready for CSV. */
export function mergePages(pages: PageResult[], opts: MergeOptions): string[][] {
  const out: string[][] = [];
  let header: string | null = null;
  for (const p of pages) {
    let table = opts.dropTotals ? dropTotalRows(p.table) : p.table;
    if (opts.joinWrapped) table = joinWrappedRows(table);
    for (const row of table.rows) {
      const cells = row.map((c) => c.text);
      if (cells.every((c) => c === "")) continue;
      const key = rowKey(cells);
      if (opts.dropRepeatedHeader) {
        if (header === null) header = key;
        else if (key === header) continue;
      }
      out.push(opts.addSource ? [p.file, String(p.page), ...cells] : cells);
    }
  }
  if (opts.addSource && out.length > 0) {
    // Label the source columns on the header row when the first row is a header.
    if (opts.dropRepeatedHeader) {
      out[0][0] = "file";
      out[0][1] = "page";
    }
  }
  return out;
}

const BOM = "\uFEFF";

/**
 * Spreadsheet apps run cells that start with = + - @ as formulas. A PDF can contain such text,
 * so we put an apostrophe in front, which Excel and LibreOffice treat as "show as text".
 * Plain numbers like -12.50, +3% or -$5.00 are left alone.
 */
export function neutralizeFormula(v: string): string {
  if (!/^[=+\-@\t\r]/.test(v)) return v;
  if (/^[+-]?[$€£¥₩]?[\d.,]+%?$/.test(v)) return v;
  return `'${v}`;
}

export function toCSV(rows: string[][], bom = true): string {
  const esc = (raw: string) => {
    const v = neutralizeFormula(raw);
    return /[",\r\n]/.test(v) || /^\s|\s$/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  };
  const width = Math.max(0, ...rows.map((r) => r.length));
  const body = rows.map((r) => Array.from({ length: width }, (_, i) => esc(r[i] ?? "")).join(",")).join("\r\n");
  return (bom ? BOM : "") + body + (rows.length ? "\r\n" : "");
}

export interface Layout {
  version: 1;
  region: Region | null;
  columns: number[];
}

export function parseLayout(json: string): Layout {
  const data = JSON.parse(json);
  const num = (v: unknown) => typeof v === "number" && Number.isFinite(v);
  if (data?.version !== 1 || !Array.isArray(data.columns) || !data.columns.every(num)) {
    throw new Error("This file is not a TableTrace layout.");
  }
  const r = data.region;
  if (r !== null && !(r && num(r.x0) && num(r.x1) && num(r.top) && num(r.bottom))) {
    throw new Error("The table area in this layout file is damaged.");
  }
  return { version: 1, region: r, columns: [...data.columns].sort((a: number, b: number) => a - b) };
}
