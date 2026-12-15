import { defineConfig, type Plugin } from "vite";

// Production pages only load files from their own site. (Not applied in dev, where Vite injects inline scripts.)
const csp: Plugin = {
  name: "content-security-policy",
  apply: "build",
  transformIndexHtml: (html) =>
    html.replace(
      "<head>",
      `<head>\n    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; worker-src 'self' blob:; style-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'" />`,
    ),
};

// base "./" lets the built site work from any folder, including GitHub Pages.
export default defineConfig({ base: "./", plugins: [csp] });
