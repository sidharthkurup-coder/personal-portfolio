import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("node_modules/three/") ||
            id.includes("node_modules/@react-three/") ||
            id.includes("node_modules/postprocessing/") ||
            id.includes("node_modules/three-stdlib/") ||
            id.includes("node_modules/troika-")
          ) {
            return "three-stage";
          }
        },
      },
    },
  },
});
