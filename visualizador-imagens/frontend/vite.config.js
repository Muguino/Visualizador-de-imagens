import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// O proxy repassa /api para o backend, evitando problemas de CORS em desenvolvimento.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { "/api": "http://localhost:3000" } },
});
