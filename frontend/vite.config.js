import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Dos entradas autónomas: portal de trámites (index.html) y Fila Cero (fila-cero.html).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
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
