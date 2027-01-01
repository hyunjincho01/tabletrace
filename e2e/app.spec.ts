import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { invoicePdf } from "../tests/fixtures";

const rows = (page: import("@playwright/test").Page) =>
  page.$$eval("#preview tr", (trs) => trs.map((t) => [...(t as HTMLTableRowElement).cells].map((c) => c.textContent)));

test("sample statement: automatic area, check a cell, export, remove a divider", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");

  // Keyboard can reach the main actions.
  await page.keyboard.press("Tab");
  await expect(page.locator("#openButton")).toBeFocused();

  await page.click("#sample");
  await expect(page.locator("#summary")).toContainText("Table area found automatically");
  await expect(page.locator("#summary")).toContainText("3 columns");
  expect((await rows(page))[0]).toEqual(["Date", "Description", "Amount"]);

  // Clicking a cell highlights its words on the page.
  await page.locator("#preview tr").nth(1).locator("td").nth(1).click();
  await expect(page.locator("#overlay .hit")).toHaveCount(4); // includes the joined wrapped line

  // Export merges both pages and drops the repeated header.
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("#download")]);
  const csv = readFileSync(await download.path(), "utf8").replace(/^﻿/, "");
  const lines = csv.trim().split("\r\n");
  expect(lines[0]).toBe("Date,Description,Amount");
  expect(lines.filter((l) => l.startsWith("Date"))).toHaveLength(1);
  expect(csv).not.toContain("Page 1 of 2");
  expect(lines).toHaveLength(7); // wrapped line joined

  // Double-clicking a divider removes it.
  const handle = page.locator("#overlay .handle").first();
  const box = (await handle.boundingBox())!;
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator("#summary")).toContainText("2 columns");

  expect(errors).toEqual([]);
});

test("opening the same file twice does not duplicate it", async ({ page }) => {
  await page.goto("/");
  const pdf = { name: "a.pdf", mimeType: "application/pdf", buffer: readFileSync("public/sample.pdf") };
  await page.setInputFiles("#fileInput", pdf);
  await expect(page.locator("#preview tr").first()).toBeVisible();
  await page.setInputFiles("#fileInput", pdf);
  await expect(page.locator("#toast")).toContainText("already open");
  await page.click("#closeFile");
  await expect(page.locator("#dropZone")).toBeVisible();
});

test("closing every file starts fresh, and a page with two tables says so", async ({ page }) => {
  await page.goto("/");
  await page.setInputFiles("#fileInput", "tests/files/long-statement.pdf");
  await expect(page.locator("#summary")).toContainText("5 columns");
  await page.click("#closeFile");
  await page.setInputFiles("#fileInput", "tests/files/two-tables.pdf");
  await expect(page.locator("#summary")).toContainText("Table area found automatically");
  await expect(page.locator("#pageMessage")).toContainText("more than one block");
});

test("the preview table is one Tab stop and arrow keys move between cells", async ({ page }) => {
  await page.goto("/");
  await page.click("#sample");
  await page.locator("#preview td").first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#preview tr").first().locator("td").nth(1)).toBeFocused();
  await expect(page.locator("#preview td[tabindex='0']")).toHaveCount(1);
});

test("wrapped lines are joined in the preview and the export, and can be kept separate", async ({ page }) => {
  await page.goto("/");
  await page.click("#sample");
  await expect(page.locator("#optJoin")).toBeChecked();
  await expect(page.locator("#summary")).toContainText("Table area found automatically");
  const joined = await rows(page);
  await page.uncheck("#optJoin");
  const separate = await rows(page);
  expect(separate.length).toBe(joined.length + 1);
  expect(joined.some((r) => r[1]?.endsWith("including delivery"))).toBe(true);
  expect(separate.some((r) => r[0] === "" && r[1] === "including delivery")).toBe(true);
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("#download")]);
  const separateCsv = readFileSync(await download.path(), "utf8");
  expect(separateCsv).toContain("\r\n,including delivery,");
  await page.check("#optJoin");
  const [d2] = await Promise.all([page.waitForEvent("download"), page.click("#download")]);
  const joinedCsv = readFileSync(await d2.path(), "utf8");
  expect(joinedCsv).toMatch(/including delivery/);
  expect(joinedCsv).not.toContain("\r\n,including delivery,");
});

test("total rows are left out of the preview and the export when asked", async ({ page }) => {
  await page.goto("/");
  await page.setInputFiles("#fileInput", { name: "invoice.pdf", mimeType: "application/pdf", buffer: Buffer.from(await invoicePdf()) });
  await expect(page.locator("#optTotals")).not.toBeChecked();
  await expect(page.locator("#preview tr")).toHaveCount(7);
  await page.check("#optTotals");
  await expect(page.locator("#preview tr")).toHaveCount(4);
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("#download")]);
  const csv = readFileSync(await download.path(), "utf8");
  expect(csv).toContain("Groceries");
  expect(csv).not.toMatch(/Subtotal|VAT|Total/);
});

test.describe("Korean browser language", () => {
  test.use({ locale: "ko-KR" });

  test("the interface, summary and messages are in Korean", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "ko");
    await expect(page.locator("#openButton")).toHaveText("PDF 열기");
    await expect(page.locator(".drop-title")).toHaveText("PDF 파일을 여기에 끌어다 놓으세요");
    await page.click("#sample");
    await expect(page.locator("#summary")).toContainText("자동으로 찾은 표 영역");
    await expect(page.locator("#summary")).toContainText("3열");
    await expect(page.locator("#pageLabel")).toHaveText("1 / 2 페이지");
    await expect(page.locator("label:has(#optHeader)")).toContainText("머리글");
    await page.setInputFiles("#fileInput", { name: "sample-statement.pdf", mimeType: "application/pdf", buffer: readFileSync("public/sample.pdf") });
    await expect(page.locator("#toast")).toContainText("이미 열려 있습니다");
  });
});
