import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Chrome extensions disallow inline JavaScript under Manifest V3 CSP.
// Keep JS and CSS as separate packaged assets instead of inlining them
// into index.html with vite-plugin-singlefile.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  build: {
    modulePreload: {
      polyfill: false,
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
