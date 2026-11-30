import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), { ...viteSingleFile(), apply: "build" }],
  server: {
    host: "0.0.0.0",
    port: 7000,
    strictPort: true,
    allowedHosts: true,
    cors: true,
    // الملفات بتتحدث تلقائياً في المتصفح مع كل تعديل (HMR)
    hmr: { overlay: false },
    watch: { usePolling: true, interval: 300 },
  },
  preview: {
    host: "0.0.0.0",
    port: 7000,
    strictPort: true,
    allowedHosts: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
