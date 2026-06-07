import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
server: {
  host: "0.0.0.0",
  port: 5173,
  strictPort: true,
 allowedHosts: [
  "localhost",
  "127.0.0.1",
  ".trycloudflare.com",
],
  proxy: {
    "/api": {
      target: "http://localhost:4000",
      changeOrigin: true,
    },
    "/uploads": {
      target: "http://localhost:4000",
      changeOrigin: true,
    },
  },
},
  plugins: [
    react(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
