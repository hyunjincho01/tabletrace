// All user-visible text lives here. English is the default; Korean is used when the browser language is ko.

type Params = Record<string, string | number>;
type Entry = string | ((p: Params) => string);

const english = {
  title: "TableTrace — PDF tables to CSV",
  description: "Turn tables in PDFs into CSV in your browser and check every cell against the page. Files never leave your computer.",
  file: "File",
  prevPage: "Previous page",
  nextPage: "Next page",
  closeFile: "Close this file",
  openPdfs: "Open PDFs",
  dropTitle: "Drop PDF files here",
  or: "or",
  chooseFiles: "choose files",
  trySample: "try a sample statement",
  staysLocal: "Files stay on your computer. Works with PDFs that contain text, not scanned images.",
  hint: "The table area is found automatically. To change it, drag a box around the table. Click inside it to add a column divider; drag a divider to move it; double-click a divider to remove it.",
  findColumns: "Find columns",
  findTable: "Find table automatically",
  removeDividers: "Remove dividers",
  exportAll: "Export all pages",
  optHeader: "First row is a header (repeats on later pages are removed)",
  optJoin: "Join wrapped lines to the row above",
  optTotals: "Leave out total rows (Total, Subtotal, VAT, Tax)",
  optSource: "Add file name and page number columns",
  optBom: "Make it open correctly in Excel",
  downloadCsv: "Download CSV",
  reuseLayout: "Reuse this layout",
  reuseHelp: "Save the table area and dividers, then load them next time you get the same kind of PDF.",
  saveLayout: "Save layout",
  loadLayout: "Load layout",
  footOpen: "Open source (MIT) · ",
  footSource: "Source code",
  footUses: " · Uses ",

  notPdfs: "Those files aren't PDFs. Choose files ending in .pdf.",
  skipped: (p) => `Skipped ${p.n} file(s) that aren't PDFs.`,
  alreadyOpen: (p) => `${p.name} is already open.`,
  password: (p) => `${p.name} is password-protected. Remove the password in your PDF viewer, then open it again.`,
  cantOpen: (p) => `Couldn't open ${p.name}. It may be damaged or not a real PDF.`,
  pageOf: (p) => `Page ${p.page} of ${p.total}`,
  scanned: "This page has no readable text. It's probably a scanned image, which TableTrace can't read yet.",
  noTextInArea: "No text inside the table area on this page. Drag a new area, or click “Find table automatically”.",
  manyTables: "This page has more than one block that looks like a table. Only the largest is used. If that is the wrong one, drag a box around the table you want.",
  flagSplit: "A word crosses a column divider. Move the divider if this cell is cut in two.",
  flagSparse: "This row has fewer cells than most. It may be a wrapped line or a subtotal.",
  areaMarked: "Table area marked by you",
  areaAuto: "Table area found automatically",
  areaWhole: "Whole page",
  columns: (p) => `${p.n} column${p.n === 1 ? "" : "s"}`,
  rowsOnPage: (p) => `${p.n} row${p.n === 1 ? "" : "s"} on this page`,
  cellsToCheck: (p) => `${p.n} cell${p.n === 1 ? "" : "s"} to check (highlighted)`,
  noColumns: "Couldn't find clear columns here. Mark just the table area, or click to add dividers yourself.",
  reading: (p) => `Reading page ${p.done} of ${p.total}…`,
  noTableText: "No table text was found inside the marked area on any page.",
  exported: (p) => `${p.rows} rows from ${p.pages} page${p.pages === 1 ? "" : "s"}.`,
  exportError: "Something went wrong while reading the pages. Try again, or open fewer files at once.",
  sampleError: "Couldn't load the sample PDF. Check your connection and try again.",
  layoutLoaded: "Layout loaded.",
  badJson: "That file isn't valid JSON.",
  notLayout: "This file is not a TableTrace layout.",
  badArea: "The table area in this layout file is damaged.",
} satisfies Record<string, Entry>;

export type Key = keyof typeof english;

const ko: Record<Key, Entry> = {
  title: "TableTrace — PDF 표를 CSV로",
  description: "PDF 안의 표를 브라우저에서 CSV로 바꾸고 모든 칸을 원본 페이지와 대조해 확인하세요. 파일은 내 컴퓨터 밖으로 나가지 않습니다.",
  file: "파일",
  prevPage: "이전 페이지",
  nextPage: "다음 페이지",
  closeFile: "이 파일 닫기",
  openPdfs: "PDF 열기",
  dropTitle: "PDF 파일을 여기에 끌어다 놓으세요",
  or: "또는",
  chooseFiles: "파일 선택",
  trySample: "예시 명세서로 해보기",
  staysLocal: "파일은 내 컴퓨터에만 있습니다. 글자가 들어 있는 PDF에서 작동하며, 스캔한 이미지는 읽지 못합니다.",
  hint: "표 영역은 자동으로 찾습니다. 바꾸려면 표 둘레에 상자를 끌어 그리세요. 상자 안을 클릭하면 열 구분선이 생기고, 구분선을 끌면 옮기고, 더블클릭하면 지웁니다.",
  findColumns: "열 찾기",
  findTable: "표 자동으로 찾기",
  removeDividers: "구분선 모두 지우기",
  exportAll: "모든 페이지 내보내기",
  optHeader: "첫 행은 머리글 (뒤 페이지에서 반복되면 제거)",
  optJoin: "줄바꿈된 줄을 위 행에 합치기",
  optTotals: "합계 행 제외 (Total, Subtotal, VAT, Tax, 합계, 소계, 총계, 부가세)",
  optSource: "파일 이름과 페이지 번호 열 추가",
  optBom: "엑셀에서 한글이 깨지지 않게 열기",
  downloadCsv: "CSV 내려받기",
  reuseLayout: "이 레이아웃 다시 쓰기",
  reuseHelp: "표 영역과 구분선을 저장해 두었다가, 같은 형식의 PDF를 받으면 불러오세요.",
  saveLayout: "레이아웃 저장",
  loadLayout: "레이아웃 불러오기",
  footOpen: "오픈소스 (MIT) · ",
  footSource: "소스 코드",
  footUses: " · 사용: ",

  notPdfs: "PDF 파일이 아닙니다. .pdf로 끝나는 파일을 선택하세요.",
  skipped: (p) => `PDF가 아닌 파일 ${p.n}개는 건너뛰었습니다.`,
  alreadyOpen: (p) => `${p.name} 파일은 이미 열려 있습니다.`,
  password: (p) => `${p.name} 파일은 암호가 걸려 있습니다. PDF 뷰어에서 암호를 해제한 뒤 다시 여세요.`,
  cantOpen: (p) => `${p.name} 파일을 열 수 없습니다. 손상되었거나 올바른 PDF가 아닐 수 있습니다.`,
  pageOf: (p) => `${p.page} / ${p.total} 페이지`,
  scanned: "이 페이지에는 읽을 수 있는 글자가 없습니다. 스캔한 이미지로 보이며, TableTrace는 아직 이를 읽지 못합니다.",
  noTextInArea: "이 페이지의 표 영역 안에 글자가 없습니다. 영역을 새로 끌어 그리거나 “표 자동으로 찾기”를 누르세요.",
  manyTables: "이 페이지에는 표처럼 보이는 덩어리가 둘 이상 있습니다. 가장 큰 것만 사용합니다. 다른 표가 필요하면 원하는 표 둘레에 상자를 끌어 그리세요.",
  flagSplit: "글자가 열 구분선에 걸쳐 있습니다. 칸이 둘로 잘렸다면 구분선을 옮기세요.",
  flagSparse: "이 행은 다른 행보다 칸이 적습니다. 줄바꿈된 줄이거나 소계일 수 있습니다.",
  areaMarked: "직접 지정한 표 영역",
  areaAuto: "자동으로 찾은 표 영역",
  areaWhole: "페이지 전체",
  columns: (p) => `${p.n}열`,
  rowsOnPage: (p) => `이 페이지 ${p.n}행`,
  cellsToCheck: (p) => `확인할 칸 ${p.n}개 (강조 표시)`,
  noColumns: "여기서는 뚜렷한 열을 찾지 못했습니다. 표 영역만 지정하거나, 클릭해서 구분선을 직접 추가하세요.",
  reading: (p) => `${p.total}페이지 중 ${p.done}페이지 읽는 중…`,
  noTableText: "어느 페이지에서도 지정한 영역 안의 표 글자를 찾지 못했습니다.",
  exported: (p) => `${p.pages}페이지에서 ${p.rows}행을 내보냈습니다.`,
  exportError: "페이지를 읽는 중 문제가 생겼습니다. 다시 시도하거나 한 번에 여는 파일 수를 줄여 보세요.",
  sampleError: "예시 PDF를 불러오지 못했습니다. 연결을 확인하고 다시 시도하세요.",
  layoutLoaded: "레이아웃을 불러왔습니다.",
  badJson: "올바른 JSON 파일이 아닙니다.",
  notLayout: "TableTrace 레이아웃 파일이 아닙니다.",
  badArea: "이 레이아웃 파일의 표 영역 정보가 손상되었습니다.",
};

export const locale: "ko" | "en" = (navigator.languages?.[0] ?? navigator.language ?? "en").toLowerCase().startsWith("ko") ? "ko" : "en";

const dict: Record<Key, Entry> = locale === "ko" ? ko : english;

/** The English text, used to recognise errors thrown by the extraction code. */
export const en = (key: Key): string => english[key] as string;

export function t(key: Key, params: Params = {}): string {
  const e = dict[key];
  return typeof e === "function" ? e(params) : e;
}

/** Fill the static text in index.html. Elements opt in with data-i18n (text) or data-i18n-aria (aria-label). */
export function applyStatic() {
  document.documentElement.lang = locale;
  document.title = t("title");
  document.querySelector('meta[name="description"]')?.setAttribute("content", t("description"));
  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((e) => { e.textContent = t(e.dataset.i18n as Key); });
  document.querySelectorAll<HTMLElement>("[data-i18n-aria]").forEach((e) => { e.setAttribute("aria-label", t(e.dataset.i18nAria as Key)); });
}
