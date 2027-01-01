# TableTrace

Turn tables in PDFs into CSV in your browser, and check every cell against the page before you use the data.

Your files never leave your computer. There is no upload, no account, and no server.

![TableTrace: a PDF page with the table area and column dividers on the left, the extracted table on the right](docs/screenshot.png)

[한국어 안내](README.ko.md)

## Why

Bank statements, invoices, research reports and government statistics often arrive as PDFs. Getting the table out usually means one of these:

- copying by hand, which is slow and easy to get wrong,
- uploading the file to an online converter, which is a problem for private documents,
- paying for a tool that limits how many pages or files you can convert,
- using [Tabula](https://github.com/tabulapdf/tabula), whose authors say the desktop app is unlikely to get updates.

Converters also make silent mistakes: a word lands in the wrong column, or a wrapped line becomes its own row. You only notice later, in a spreadsheet.

TableTrace is built around checking:

- **Click any cell** to see exactly which words on the page it came from.
- **Cells that may be wrong are highlighted**: a word crossing a column divider, or a row with far fewer cells than the others.
- **Set the columns once, apply them everywhere**: every page of every PDF you open is converted with the same table area and dividers, then merged into one CSV.
- **Save the layout** and load it next month when the same kind of PDF arrives.

## How it compares

| | TableTrace | Tabula | Online converters | Docling / Camelot |
|---|---|---|---|---|
| Install | None (web page) | Java desktop app | None | Python library |
| Files stay on your computer | Yes | Yes | Usually no | Yes |
| Many files into one CSV | Yes | One at a time | Often paid | With code |
| Shows where each cell came from | Yes | No | No | No |
| Scanned PDFs (OCR) | No (planned) | No | Some | Docling: yes |

If you work in Python and want the best extraction quality on complex tables, use [Docling](https://github.com/docling-project/docling). TableTrace is for people who want a quick, checkable result without writing code.

## Use it

**Online:** open https://hyunjincho01.github.io/tabletrace/ (available once the site is published).

1. Click **Open PDFs** and pick one or more PDFs with the same layout, or click **try a sample statement**.
2. TableTrace finds the table on each page and leaves out titles, addresses and page numbers. If it picks the wrong area, drag a box around the table yourself.
3. Fix column dividers if needed: click inside the table to add one, drag to move, double-click to remove.
4. Click the highlighted cells to check them against the page.
5. Click **Download CSV**. All pages of all opened files go into one file.

Options when exporting:

- **First row is a header**: header rows that repeat on later pages are removed.
- **Join wrapped lines to the row above**: a line that wraps onto its own row is appended to the cell above it. Short rows such as subtotals are joined too; turn it off to keep them separate. Lines are joined within a page only. (on by default)
- **Leave out total rows**: rows whose first filled cell starts with Total, Subtotal, VAT, Tax (or 합계, 소계, 총계, 부가세) are not exported or shown in the preview. The first row of a page is always kept, in case it is a header. A row such as "Total cost of item" would also be left out, so check the preview. (off by default)
- **Add file name and page number columns**: useful when merging many files.
- **Make it open correctly in Excel**: adds a marker so Excel reads Korean, accents and other non-English text correctly.

Text that would run as a spreadsheet formula (starting with `=`, `+`, `-` or `@`, other than plain numbers) gets an apostrophe in front, so a PDF can't sneak a formula into your spreadsheet.

## Run it on your own computer

You need [Node.js](https://nodejs.org/) 22.13 or later.

```sh
git clone https://github.com/hyunjincho01/tabletrace.git
cd tabletrace
npm install
npm run dev
```

Then open the address shown in the terminal (usually http://localhost:5173). For more sample PDFs, run `npm run examples`; they are written to `examples/`.

Tests: `npm test` (logic and real PDFs). Browser tests: `npx playwright install chromium` once, then `npm run test:e2e`.

To build the static site: `npm run build`. The `dist/` folder can be served from any static host.

## Limits

- Only PDFs that contain text. Scanned pages are images; TableTrace tells you when a page has no text.
- One table area per layout. If a page has two tables, export them separately.
- Cells that span several columns or rows are not merged back together, and headers spread over two lines come out as two rows.
- Rotated tables (printed sideways) are not supported.
- Very narrow gaps between columns may not be found automatically; click to add a divider.
- Password-protected PDFs must be unlocked first.
- Marking the table area and moving dividers need a mouse or trackpad. Opening files, checking cells and exporting work with the keyboard.
- Built for desktop screens.
- The interface is in English, or in Korean when your browser language is Korean.

See [ROADMAP.md](ROADMAP.md) for what's planned.

## How it works

PDF.js reads the position of every word on the page. TableTrace groups words into rows by their vertical position and finds column dividers where there is a vertical gap that almost no row crosses. All of this lives in [`src/extract.ts`](src/extract.ts), which has no browser or PDF dependencies and is covered by tests.

## Contributing

Bug reports with a sample PDF (with private data removed) are the most useful contribution. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).

TableTrace uses [PDF.js](https://github.com/mozilla/pdf.js) by Mozilla, licensed under Apache-2.0.
