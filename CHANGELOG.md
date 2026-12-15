# Changelog

## 0.1.0 — first release

- Open one or more text-based PDFs in the browser; nothing is uploaded.
- Mark the table area by dragging; column dividers are found automatically and can be added, moved or removed.
- Click a cell to highlight the words it came from on the page.
- Cells that may be wrong are highlighted: words crossing a divider, and rows with far fewer cells than the rest.
- Export every page of every open file into one CSV, with options to remove repeated headers, add file and page columns, and make the file open correctly in Excel.
- Save and load layouts (table area and dividers) as a small JSON file.
- Reads Korean, Japanese and Chinese PDFs that use non-embedded fonts.
- Clear messages for scanned pages, password-protected files and files that aren't PDFs.

Known limits: no scanned PDFs, one table area per layout, merged cells are not rebuilt.
