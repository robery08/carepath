import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/",
  plugins: [react()],
  build: {
    outDir: "dist-admin",
    emptyOutDir: true,
    rollupOptions: {
      input: "admin-site/index.html",
    },
  },
});
