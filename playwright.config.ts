import { defineConfig } from "@playwright/test";

// Runs against the production build. Set CHROME_PATH to use an installed Chrome instead of
// Playwright's own browser (run `npx playwright install chromium` once otherwise).
export default defineConfig({
  testDir: "e2e",
  use: {
    baseURL: "http://localhost:4174/",
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
  webServer: { command: "npx vite preview --port 4174 --strictPort", url: "http://localhost:4174/", reuseExistingServer: false },
});
