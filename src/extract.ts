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
 * Guesses column boundaries from vertical gaps that (almost) no row crosses.
 * A title spanning the whole width is tolerated because up to 10% of rows may cross a gap.
 */
export function detectColumns(words: Word[], region: Region | null, minGap = 4): number[] {
  const idx = words.map((_, i) => i).filter((i) => inRegion(words[i], region));
  if (idx.length === 0) return [];
  const rows = groupRows(words, idx);
  const left = Math.floor(Math.min(...idx.map((i) => words[i].x0)));
  const right = Math.ceil(Math.max(...idx.map((i) => words[i].x1)));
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
    if (columnCount > 1 && filled[k] > 0 && filled[k] < typical / 2) {
      r.forEach((c) => c.text && c.flags.push("sparse-row"));
    }
  });
  return { rows, columnCount };
}

export interface PageResult {
  file: string;
  page: number;
  table: Table;
}

export interface MergeOptions {
  addSource: boolean;
  dropRepeatedHeader: boolean;
}

const rowKey = (cells: string[]) => cells.map((c) => c.trim().toLowerCase()).join("\u0001");

/** Merges per-page tables into plain string rows ready for CSV. */
export function mergePages(pages: PageResult[], opts: MergeOptions): string[][] {
  const out: string[][] = [];
  let header: string | null = null;
  for (const p of pages) {
    for (const row of p.table.rows) {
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

export function toCSV(rows: string[][], bom = true): string {
  const esc = (v: string) => (/[",\r\n]/.test(v) || /^\s|\s$/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const width = Math.max(0, ...rows.map((r) => r.length));
  const body = rows.map((r) => Array.from({ length: width }, (_, i) => esc(r[i] ?? "")).join(",")).join("\r\n");
  return (bom ? "﻿" : "") + body + (rows.length ? "\r\n" : "");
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
