import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  server: {
    proxy: {
      "/kraken": {
        target: "https://api.kraken.com",
        changeOrigin: true,
        secure: true,

        rewrite: (path) =>
          path.replace(/^\/kraken/, ""),
      },

      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
    },
  },
});