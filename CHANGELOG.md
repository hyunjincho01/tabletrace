# Changelog

## Unreleased

- New export option **Join wrapped lines to the row above** (on by default): a line that wraps onto its own row is appended to the cell above it. The preview shows the same result. Turn it off to keep wrapped lines as separate rows.
- New export option **Leave out total rows** (off by default): rows starting with Total, Subtotal, VAT, Tax, 합계, 소계, 총계 or 부가세 are left out of the preview and the CSV.
- The interface is shown in Korean when the browser language is Korean (buttons, hints and messages). Other languages still see English.

## 0.1.1 — 2026-12-28

- Words printed twice to fake bold text are no longer doubled in cells.
- Pages with two columns of running text (articles, contracts) are no longer mistaken for a table.

## 0.1.0 — 2026-12-15, first release

- Open one or more text-based PDFs in the browser, or try the built-in sample; nothing is uploaded.
- The table area is found automatically on each page (titles, addresses and page numbers are left out); you can also mark it by dragging.
- When a page has more than one table, TableTrace says so and uses the largest.
- Column dividers are found automatically and can be added, moved or removed.
- Click a cell to highlight the words it came from on the page.
- Cells that may be wrong are highlighted: words crossing a divider, and rows with far fewer cells than the rest.
- Export every page of every open file into one CSV, with options to remove repeated headers, add file and page columns, and make the file open correctly in Excel.
- Text that looks like a spreadsheet formula is exported so it can't run in Excel.
- Close a file; opening the same file twice is detected.
- Save and load layouts (table area and dividers) as a small JSON file.
- Reads Korean, Japanese and Chinese PDFs that use non-embedded fonts.
- Clear messages for scanned pages, password-protected files and files that aren't PDFs.

Known limits: no scanned PDFs, one table area per layout, merged cells are not rebuilt.
