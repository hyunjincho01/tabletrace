import { describe, expect, it } from "vitest";
import { buildTable, detectColumns, dropDuplicateWords, dropTotalRows, isTotalRow, mergePages, neutralizeFormula, parseLayout, toCSV, type Word } from "../src/extract";

const w = (text: string, x0: number, top: number, width = text.length * 5): Word => ({
  text, x0, x1: x0 + width, top, bottom: top + 10,
});

const grid: Word[] = [
  w("Name", 10, 0), w("Qty", 100, 0), w("Price", 200, 0),
  w("Apple", 10, 20), w("3", 100, 20), w("1.20", 200, 20),
  w("Pear", 10, 40), w("12", 100, 40), w("0.80", 200, 40),
];

describe("detectColumns", () => {
  it("finds one line between each pair of columns", () => {
    const lines = detectColumns(grid, null);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBeGreaterThan(35);
    expect(lines[0]).toBeLessThan(100);
    expect(lines[1]).toBeGreaterThan(115);
    expect(lines[1]).toBeLessThan(200);
  });

  it("ignores a title row that spans the whole width", () => {
    const rows: Word[] = [];
    for (let r = 0; r < 12; r++) rows.push(w("a", 10, r * 20 + 40), w("b", 100, r * 20 + 40));
    const title = w("A very long title across the table", 10, 0, 150);
    expect(detectColumns([title, ...rows], null)).toHaveLength(1);
  });

  it("returns nothing for an empty area", () => {
    expect(detectColumns(grid, { x0: 500, x1: 600, top: 0, bottom: 10 })).toEqual([]);
  });
});

describe("buildTable", () => {
  it("places words in rows and columns", () => {
    const t = buildTable(grid, null, [60, 150]);
    expect(t.rows.map((r) => r.map((c) => c.text))).toEqual([
      ["Name", "Qty", "Price"], ["Apple", "3", "1.20"], ["Pear", "12", "0.80"],
    ]);
  });

  it("only uses words inside the table area", () => {
    const t = buildTable([...grid, w("Footer", 10, 300)], { x0: 0, x1: 300, top: -5, bottom: 55 }, [60, 150]);
    expect(t.rows).toHaveLength(3);
  });

  it("flags a word cut by a column line", () => {
    const t = buildTable([w("Description", 10, 0, 80), w("x", 120, 0)], null, [50]);
    expect(t.rows[0][0].flags).toContain("split");
  });

  it("flags rows with far fewer cells than usual", () => {
    const t = buildTable([...grid, w("continued", 10, 60)], null, [60, 150]);
    expect(t.rows[3][0].flags).toContain("sparse-row");
    expect(t.rows[1][0].flags).toEqual([]);
  });

  it("keeps track of which words made each cell", () => {
    const t = buildTable(grid, null, [60, 150]);
    expect(t.rows[1][2].words.map((i) => grid[i].text)).toEqual(["1.20"]);
  });
});

describe("mergePages and toCSV", () => {
  const page = (n: number) => ({ file: "a.pdf", page: n, table: buildTable(grid, null, [60, 150]) });

  it("drops the header when it repeats on later pages", () => {
    const rows = mergePages([page(1), page(2)], { addSource: false, dropRepeatedHeader: true });
    expect(rows).toHaveLength(5);
  });

  it("adds file and page columns", () => {
    const rows = mergePages([page(1), page(2)], { addSource: true, dropRepeatedHeader: true });
    expect(rows[0]).toEqual(["file", "page", "Name", "Qty", "Price"]);
    expect(rows[4]).toEqual(["a.pdf", "2", "Pear", "12", "0.80"]);
  });

  it("quotes commas, quotes and line breaks", () => {
    expect(toCSV([["a,b", 'say "hi"', "x"]], false)).toBe('"a,b","say ""hi""",x\r\n');
  });

  it("starts with a byte order mark for Excel by default", () => {
    expect(toCSV([["x"]]).charCodeAt(0)).toBe(0xfeff);
  });
});

describe("parseLayout", () => {
  it("reads a saved layout", () => {
    const l = parseLayout('{"version":1,"region":null,"columns":[200,100]}');
    expect(l.columns).toEqual([100, 200]);
  });
  it("explains what is wrong with a bad file", () => {
    expect(() => parseLayout('{"hello":1}')).toThrow(/not a TableTrace layout/);
  });
});

describe("neutralizeFormula", () => {
  it("stops spreadsheet formulas from running", () => {
    expect(neutralizeFormula('=HYPERLINK("http://x")')).toBe(`'=HYPERLINK("http://x")`);
    expect(neutralizeFormula("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(neutralizeFormula("+82-10-1234")).toBe("'+82-10-1234");
  });
  it("leaves numbers and normal text alone", () => {
    for (const v of ["-12.50", "+3%", "1,234.00", "Rent", ""]) expect(neutralizeFormula(v)).toBe(v);
  });
});

describe("sparse rows", () => {
  it("flags a row that fills half of four columns", () => {
    const rows: Word[] = [];
    for (let r = 0; r < 4; r++) [10, 100, 200, 300].forEach((x) => rows.push(w("v", x, r * 20)));
    rows.push(w("wrap", 100, 80), w("x", 300, 80));
    const t = buildTable(rows, null, [50, 150, 250]);
    expect(t.rows[4][1].flags).toContain("sparse-row");
  });
});

describe("real-world PDF quirks", () => {
  it("removes words printed twice to fake bold text", () => {
    const words = [w("May", 10, 0), w("May", 10.4, 0.3), w("15", 40, 0)];
    expect(dropDuplicateWords(words).map((x) => x.text)).toEqual(["May", "15"]);
  });

  it("does not treat two columns of running text as a table", async () => {
    const { findTableBlocks } = await import("../src/extract");
    const sentence = "the quick brown fox jumps over the lazy dog".split(" ");
    const words: Word[] = [];
    for (let r = 0; r < 12; r++) {
      sentence.forEach((t, i) => words.push(w(t, 10 + i * 22, r * 14, 20)));
      sentence.forEach((t, i) => words.push(w(t, 260 + i * 22, r * 14, 20)));
    }
    expect(findTableBlocks(words)).toEqual([]);
  });
});

describe("isTotalRow", () => {
  const row = (...texts: string[]) => texts.map((text) => ({ text, words: [], flags: [] }));
  it.each(["Total", "total 12.00", "Subtotal", "Sub total", "VAT 10%", "Tax", "합계", "소계 1,000", "총계", "부가세"])("matches %s", (t) => {
    expect(isTotalRow(row("", t, "5"))).toBe(true);
  });
  it.each(["Totally new", "Taxi", "Coffee total", "Vatican", "12.50"])("does not match %s", (t) => {
    expect(isTotalRow(row(t, "x"))).toBe(false);
  });
  it("ignores empty rows", () => {
    expect(isTotalRow(row("", ""))).toBe(false);
  });
});

describe("dropTotalRows", () => {
  const cell = (text: string) => ({ text, words: [], flags: [] });
  it("keeps a first row that looks like a total (a header such as Tax | Rate)", () => {
    const table = { columnCount: 2, rows: [[cell("Tax"), cell("Rate")], [cell("Food"), cell("5%")], [cell("Total"), cell("5")]] };
    expect(dropTotalRows(table).rows.map((r) => r[0].text)).toEqual(["Tax", "Food"]);
  });
});
