import { GlobalWorkerOptions, getDocument, type PDFDocumentProxy } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import {
  buildTable, detectColumns, dropTotalRows, joinWrappedRows, findTableBlocks, mergePages, parseLayout, suggestRegion, toCSV,
  type Layout, type PageResult, type Region, type Table, type Word,
} from "./extract";
import { pageWords, type PdfPage } from "./pdf-words";

GlobalWorkerOptions.workerSrc = workerUrl;

interface PageData { words: Word[]; width: number; height: number }
interface OpenFile { name: string; size: number; doc: PDFDocumentProxy; pages: Map<number, PageData> }

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const SVG = "http://www.w3.org/2000/svg";

const state = {
  files: [] as OpenFile[],
  fileIndex: 0,
  page: 1,
  layout: { version: 1, region: null, columns: [] } as Layout,
  table: null as Table | null,
  selected: null as [number, number] | null,
};

// ---------- loading ----------

async function openFiles(list: FileList | File[]) {
  const all = [...list];
  const pdfs = all.filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
  if (pdfs.length === 0) return toast("Those files aren't PDFs. Choose files ending in .pdf.");
  const notes: string[] = [];
  if (pdfs.length < all.length) notes.push(`Skipped ${all.length - pdfs.length} file(s) that aren't PDFs.`);
  const opened: OpenFile[] = [];
  for (const f of pdfs) {
    if (state.files.some((o) => o.name === f.name && o.size === f.size)) {
      notes.push(`${f.name} is already open.`);
      continue;
    }
    try {
      const doc = await getDocument({
        data: new Uint8Array(await f.arrayBuffer()),
        // Needed to read text in many Korean, Japanese and Chinese PDFs.
        cMapUrl: "./cmaps/",
        cMapPacked: true,
        standardFontDataUrl: "./standard_fonts/",
      }).promise;
      opened.push({ name: f.name, size: f.size, doc, pages: new Map() });
    } catch (err) {
      const name = (err as { name?: string })?.name;
      notes.push(name === "PasswordException"
        ? `${f.name} is password-protected. Remove the password in your PDF viewer, then open it again.`
        : `Couldn't open ${f.name}. It may be damaged or not a real PDF.`);
    }
  }
  if (notes.length) toast(notes.join(" "));
  if (opened.length === 0) return;
  // Show the first file that was just opened.
  state.fileIndex = state.files.length;
  state.page = 1;
  state.files.push(...opened);
  $("empty").hidden = true;
  $("work").hidden = false;
  $("fileNav").hidden = false;
  $("closeFile").hidden = false;
  renderFileSelect();
  await showPage();
  if (state.layout.columns.length === 0) detect();
}

function closeFile() {
  state.files.splice(state.fileIndex, 1)[0]?.doc.cleanup();
  if (state.files.length === 0) {
    // Start fresh: the next PDF may have a completely different table.
    state.layout = { version: 1, region: null, columns: [] };
    $("work").hidden = true;
    $("fileNav").hidden = true;
    $("closeFile").hidden = true;
    $("empty").hidden = false;
    return;
  }
  state.fileIndex = Math.min(state.fileIndex, state.files.length - 1);
  state.page = 1;
  renderFileSelect();
  showPage();
}

async function loadPage(file: OpenFile, n: number): Promise<PageData> {
  let data = file.pages.get(n);
  if (!data) {
    data = await pageWords((await file.doc.getPage(n)) as unknown as PdfPage);
    file.pages.set(n, data);
  }
  return data;
}

// ---------- page view ----------

const canvas = $<HTMLCanvasElement>("pageCanvas");
const overlay = document.getElementById("overlay") as unknown as SVGSVGElement;
let renderTask: { cancel(): void; promise: Promise<void> } | null = null;

async function showPage() {
  const file = state.files[state.fileIndex];
  const page = await file.doc.getPage(state.page);
  const data = await loadPage(file, state.page);
  const available = Math.max(300, $("pageWrap").parentElement!.clientWidth - 34);
  const scale = Math.min(2, available / data.width);
  const ratio = window.devicePixelRatio || 1;
  const viewport = page.getViewport({ scale: scale * ratio });
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  canvas.style.width = `${Math.floor(data.width * scale)}px`;
  canvas.style.height = `${Math.floor(data.height * scale)}px`;
  overlay.setAttribute("viewBox", `0 0 ${data.width} ${data.height}`);
  renderTask?.cancel();
  renderTask = page.render({ canvas, viewport });
  renderTask.promise.catch(() => { /* cancelled by a newer render */ });

  $("pageLabel").textContent = `Page ${state.page} of ${file.doc.numPages}`;
  $<HTMLButtonElement>("prevPage").disabled = state.page <= 1;
  $<HTMLButtonElement>("nextPage").disabled = state.page >= file.doc.numPages;
  state.selected = null;
  refresh();
}

function currentPage(): PageData | undefined {
  return state.files[state.fileIndex]?.pages.get(state.page);
}

/** The table area for a page: the one the user marked, or one found automatically. */
function areaFor(data: PageData): Region | null {
  return state.layout.region ?? suggestRegion(data.words);
}

function refresh() {
  const data = currentPage();
  if (!data) return;
  const built = buildTable(data.words, areaFor(data), state.layout.columns);
  const kept = $<HTMLInputElement>("optTotals").checked ? dropTotalRows(built) : built;
  state.table = $<HTMLInputElement>("optJoin").checked ? joinWrappedRows(kept) : kept;
  $("exportStatus").textContent = "";
  drawOverlay(data);
  renderTable(data);
}

function el<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, string | number>) {
  const e = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

function drawOverlay(data: PageData) {
  overlay.replaceChildren();
  const r = areaFor(data);
  if (r) {
    const auto = state.layout.region === null;
    overlay.append(el("rect", { class: auto ? "area auto" : "area", x: r.x0, y: r.top, width: r.x1 - r.x0, height: r.bottom - r.top }));
  }
  const top = r ? r.top : 0;
  const bottom = r ? r.bottom : data.height;

  // Cells that need a look
  state.table?.rows.forEach((row) => row.forEach((cell) => {
    if (!cell.flags.length) return;
    for (const i of cell.words) {
      const w = data.words[i];
      overlay.append(el("rect", { class: "warn", x: w.x0, y: w.top, width: w.x1 - w.x0, height: w.bottom - w.top }));
    }
  }));

  // The selected cell's source words
  if (state.selected && state.table) {
    const cell = state.table.rows[state.selected[0]]?.[state.selected[1]];
    for (const i of cell?.words ?? []) {
      const w = data.words[i];
      overlay.append(el("rect", { class: "hit", x: w.x0 - 1, y: w.top - 1, width: w.x1 - w.x0 + 2, height: w.bottom - w.top + 2 }));
    }
  }

  state.layout.columns.forEach((x, i) => {
    const handle = el("line", { class: "handle", x1: x, x2: x, y1: top, y2: bottom });
    handle.dataset.index = String(i);
    overlay.append(handle, el("line", { class: "divider", x1: x, x2: x, y1: top, y2: bottom }));
  });
}

function renderTable(data: PageData) {
  const table = $<HTMLTableElement>("preview");
  table.replaceChildren();
  const t = state.table!;
  const msg = $("pageMessage");
  msg.hidden = true;
  if (data.words.length === 0) {
    msg.textContent = "This page has no readable text. It's probably a scanned image, which TableTrace can't read yet.";
    msg.hidden = false;
  } else if (t.rows.length === 0) {
    msg.textContent = "No text inside the table area on this page. Drag a new area, or click “Find table automatically”.";
    msg.hidden = false;
  } else if (state.layout.region === null && findTableBlocks(data.words).length > 1) {
    msg.textContent = "This page has more than one block that looks like a table. Only the largest is used. If that is the wrong one, drag a box around the table you want.";
    msg.hidden = false;
  }
  let flagged = 0;
  t.rows.forEach((row, r) => {
    const tr = table.insertRow();
    row.forEach((cell, c) => {
      const td = tr.insertCell();
      td.textContent = cell.text;
      if (cell.flags.length) {
        flagged++;
        td.classList.add("flag");
        td.title = cell.flags.includes("split")
          ? "A word crosses a column divider. Move the divider if this cell is cut in two."
          : "This row has fewer cells than most. It may be a wrapped line or a subtotal.";
      }
      if (state.selected?.[0] === r && state.selected?.[1] === c) td.classList.add("selected");
      // One Tab stop for the whole table; arrow keys move between cells.
      const [sr, sc] = state.selected ?? [0, 0];
      td.tabIndex = r === sr && c === sc ? 0 : -1;
      const select = (nr = r, nc = c) => {
        if (!t.rows[nr]?.[nc]) return;
        state.selected = [nr, nc];
        refresh();
        (table.rows[nr]?.cells[nc] as HTMLElement | undefined)?.focus();
      };
      td.addEventListener("click", () => select());
      td.addEventListener("keydown", (e) => {
        const moves: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(); }
        else if (moves[e.key]) { e.preventDefault(); select(r + moves[e.key][0], c + moves[e.key][1]); }
      });
    });
  });
  const area = state.layout.region ? "Table area marked by you" : areaFor(data) ? "Table area found automatically" : "Whole page";
  const parts = [area, `${t.columnCount} column${t.columnCount === 1 ? "" : "s"}`, `${t.rows.length} row${t.rows.length === 1 ? "" : "s"} on this page`];
  if (flagged) parts.push(`${flagged} cell${flagged === 1 ? "" : "s"} to check (highlighted)`);
  $("summary").textContent = parts.join(" · ");
}

// ---------- drawing on the page ----------

function toPagePoint(ev: PointerEvent) {
  const box = overlay.getBoundingClientRect();
  const data = currentPage()!;
  return { x: ((ev.clientX - box.left) / box.width) * data.width, y: ((ev.clientY - box.top) / box.height) * data.height };
}

let drag: { kind: "area"; x: number; y: number; moved: boolean } | { kind: "divider"; index: number; startX: number; moved: boolean } | null = null;
let preview: SVGRectElement | null = null;
// The overlay is redrawn after every change, so the browser's dblclick never reaches a divider.
// We detect a double click on a divider ourselves.
let lastDividerDown = { index: -1, time: 0 };

overlay.addEventListener("pointerdown", (ev) => {
  if (!currentPage() || ev.button !== 0) return;
  overlay.setPointerCapture(ev.pointerId);
  const target = ev.target as SVGElement;
  if (target.classList.contains("handle")) {
    const index = Number(target.dataset.index);
    const now = performance.now();
    if (lastDividerDown.index === index && now - lastDividerDown.time < 400) {
      state.layout.columns.splice(index, 1);
      lastDividerDown = { index: -1, time: 0 };
      drag = null;
      refresh();
      return;
    }
    lastDividerDown = { index: -1, time: 0 };
    drag = { kind: "divider", index, startX: toPagePoint(ev).x, moved: false };
    return;
  }
  const p = toPagePoint(ev);
  drag = { kind: "area", x: p.x, y: p.y, moved: false };
});

overlay.addEventListener("pointermove", (ev) => {
  if (!drag) return;
  const p = toPagePoint(ev);
  if (drag.kind === "divider") {
    if (!drag.moved && Math.abs(p.x - drag.startX) < 2) return; // ignore hand jitter
    drag.moved = true;
    const r = areaFor(currentPage()!);
    state.layout.columns[drag.index] = r ? Math.min(r.x1, Math.max(r.x0, p.x)) : p.x;
    refresh();
    overlay.querySelectorAll(".divider")[drag.index]?.classList.add("active");
    return;
  }
  if (!drag.moved && Math.hypot(p.x - drag.x, p.y - drag.y) < 4) return;
  drag.moved = true;
  preview?.remove();
  preview = el("rect", {
    class: "area", x: Math.min(p.x, drag.x), y: Math.min(p.y, drag.y),
    width: Math.abs(p.x - drag.x), height: Math.abs(p.y - drag.y),
  });
  overlay.append(preview);
});

overlay.addEventListener("pointerup", (ev) => {
  if (!drag) return;
  const p = toPagePoint(ev);
  if (drag.kind === "divider") {
    // A press without movement may be the first half of a double click.
    if (!drag.moved) lastDividerDown = { index: drag.index, time: performance.now() };
    state.layout.columns.sort((a, b) => a - b);
  } else if (drag.moved) {
    const region: Region = { x0: Math.min(p.x, drag.x), x1: Math.max(p.x, drag.x), top: Math.min(p.y, drag.y), bottom: Math.max(p.y, drag.y) };
    state.layout.region = region;
    // Dividers outside the new area are meaningless; find fresh ones inside it.
    state.layout.columns = detectColumns(currentPage()!.words, region);
  } else {
    const r = areaFor(currentPage()!);
    const inside = !r || (p.x > r.x0 && p.x < r.x1 && p.y > r.top && p.y < r.bottom);
    if (inside) state.layout.columns = [...state.layout.columns, p.x].sort((a, b) => a - b);
  }
  drag = null;
  preview = null;
  state.selected = null;
  refresh();
});

// ---------- actions ----------

function detect() {
  const data = currentPage();
  if (!data) return;
  state.layout.columns = detectColumns(data.words, areaFor(data));
  state.selected = null;
  refresh();
  if (data.words.length && state.layout.columns.length === 0) {
    toast("Couldn't find clear columns here. Mark just the table area, or click to add dividers yourself.");
  }
}

async function exportCSV() {
  const status = $("exportStatus");
  const button = $<HTMLButtonElement>("download");
  button.disabled = true;
  try {
    const total = state.files.reduce((n, f) => n + f.doc.numPages, 0);
    const results: PageResult[] = [];
    let done = 0;
    for (const file of state.files) {
      for (let n = 1; n <= file.doc.numPages; n++) {
        status.textContent = `Reading page ${++done} of ${total}…`;
        const data = await loadPage(file, n);
        results.push({ file: file.name, page: n, table: buildTable(data.words, areaFor(data), state.layout.columns) });
      }
    }
    const rows = mergePages(results, {
      addSource: $<HTMLInputElement>("optSource").checked,
      dropRepeatedHeader: $<HTMLInputElement>("optHeader").checked,
      joinWrapped: $<HTMLInputElement>("optJoin").checked,
      dropTotals: $<HTMLInputElement>("optTotals").checked,
    });
    if (rows.length === 0) {
      status.textContent = "";
      return toast("No table text was found inside the marked area on any page.");
    }
    const base = state.files.length === 1 ? state.files[0].name.replace(/\.pdf$/i, "") : "tables";
    download(`${base}.csv`, toCSV(rows, $<HTMLInputElement>("optBom").checked), "text/csv;charset=utf-8");
    status.textContent = `${rows.length} rows from ${total} page${total === 1 ? "" : "s"}.`;
  } catch (err) {
    console.error(err);
    status.textContent = "";
    toast("Something went wrong while reading the pages. Try again, or open fewer files at once.");
  } finally {
    button.disabled = false;
  }
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let toastTimer = 0;
function toast(text: string) {
  const t = $("toast");
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (t.hidden = true), 6000);
}

function renderFileSelect() {
  const select = $<HTMLSelectElement>("fileSelect");
  select.replaceChildren(...state.files.map((f, i) => new Option(f.name, String(i), false, i === state.fileIndex)));
  select.hidden = state.files.length < 2;
}

// ---------- wiring ----------

for (const id of ["optJoin", "optTotals"]) {
  $<HTMLInputElement>(id).addEventListener("change", () => {
    state.selected = null; // rows shift when lines are joined or left out
    refresh();
  });
}
$<HTMLInputElement>("fileInput").addEventListener("change", (e) => {
  const input = e.target as HTMLInputElement;
  if (input.files) openFiles(input.files);
  input.value = "";
});
const zone = $("dropZone");
document.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("over"); });
document.addEventListener("dragleave", () => zone.classList.remove("over"));
document.addEventListener("drop", (e) => {
  e.preventDefault();
  zone.classList.remove("over");
  if (e.dataTransfer?.files.length) openFiles(e.dataTransfer.files);
});
$("fileSelect").addEventListener("change", (e) => {
  state.fileIndex = Number((e.target as HTMLSelectElement).value);
  state.page = 1;
  showPage();
});
$("prevPage").addEventListener("click", () => { state.page--; showPage(); });
$("nextPage").addEventListener("click", () => { state.page++; showPage(); });
$("detect").addEventListener("click", detect);
$("autoArea").addEventListener("click", () => { state.layout.region = null; detect(); });
$("closeFile").addEventListener("click", closeFile);
for (const id of ["openButton", "openLink"]) $(id).addEventListener("click", () => $("fileInput").click());
$("loadLayout").addEventListener("click", () => $("layoutInput").click());
$("sample").addEventListener("click", async () => {
  try {
    const res = await fetch("./sample.pdf");
    if (!res.ok) throw new Error();
    openFiles([new File([await res.blob()], "sample-statement.pdf", { type: "application/pdf" })]);
  } catch {
    toast("Couldn't load the sample PDF. Check your connection and try again.");
  }
});
$("clearColumns").addEventListener("click", () => { state.layout.columns = []; refresh(); });
$("download").addEventListener("click", exportCSV);
$("saveLayout").addEventListener("click", () => {
  download("tabletrace-layout.json", JSON.stringify(state.layout, (_, v) => (typeof v === "number" ? Math.round(v * 10) / 10 : v), 2), "application/json");
});
$<HTMLInputElement>("layoutInput").addEventListener("change", async (e) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  try {
    state.layout = parseLayout(await file.text());
    state.selected = null;
    refresh();
    toast("Layout loaded.");
  } catch (err) {
    toast(err instanceof SyntaxError ? "That file isn't valid JSON." : (err as Error).message);
  }
});
let resizeTimer = 0;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => state.files.length && showPage(), 200);
});
