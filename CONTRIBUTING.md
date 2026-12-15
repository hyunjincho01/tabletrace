# Contributing

Thanks for helping. TableTrace is small on purpose, so the most valuable help is making extraction more reliable on real PDFs.

## Reporting a bug

Open an issue with:

1. What you expected in the CSV and what you got.
2. A sample PDF that shows the problem. **Remove private data first**, or recreate the layout with fake values.
3. Your browser and operating system.

## Setting up

```sh
npm install
npm run dev     # app at http://localhost:5173
npm test        # unit and PDF tests
npm run build   # type check and production build
```

## Where things are

| File | What it does |
|---|---|
| `src/extract.ts` | Rows, column detection, cell flags, merging pages, CSV. No DOM, no PDF.js. Start here. |
| `src/pdf-words.ts` | Turns PDF.js text items into positioned words. |
| `src/main.ts` | The page: drawing the overlay, mouse handling, export. |
| `tests/` | `extract.test.ts` for pure logic, `pdf.test.ts` for real PDFs generated in `fixtures.ts`. |

## Pull requests

- Keep each pull request to one change.
- Add a test. If you fix a PDF that was extracted wrongly, add a small fixture that reproduces it.
- Run `npm test` and `npm run build` before you push.
- Please don't add a framework, a server or tracking. The app must keep working fully offline once loaded.

If you used an AI tool to write the change, say so in the pull request and make sure you understand and have tested every line.
