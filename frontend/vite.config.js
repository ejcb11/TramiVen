import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const proxyTarget = process.env.BACKEND_PROXY_TARGET || "http://127.0.0.1:8000";

// Dos entradas autónomas: portal de trámites (index.html) y Fila Cero (fila-cero.html).
// El proxy /api permite probar en celulares por USB, Wi-Fi LAN o túnel HTTPS usando un solo puerto (:5173).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: true,
    allowedHosts: [".lhr.life", ".trycloudflare.com", ".ngrok-free.app", ".loca.lt"],
    proxy: {
      "/api": {
        target: proxyTarget,
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        fila: resolve(import.meta.dirname, "fila-cero.html"),
      },
    },
  },
});
