import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(({ command }) => ({
  // اسم المستودع "-_-" بدون مسافات → المسار الصحيح على GitHub Pages هو "/-_-/"
  // في وضع التطوير (dev) نرجّع الجذر "/" عشان لوحة المعاينة في Arena تشتغل على الروت مباشرة
  base: command === "build" ? "/-_-/" : "/",
  define: { __BUILD_ID__: JSON.stringify(Date.now().toString(36)) },
  plugins: [
    react(),
    tailwindcss(),
    // دمج كل الملفات في index.html واحد — في البناء فقط
    ...(command === "build" ? [viteSingleFile()] : []),
  ],
  server: {
    host: "0.0.0.0",
    port: 7000,
    strictPort: true,
    allowedHosts: true,
    cors: true,
    // تحديث فوري للمتصفح مع كل تعديل React / CSS (Hot Module Replacement)
    hmr: { overlay: true },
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
}));
