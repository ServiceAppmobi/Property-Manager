import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // The production CloudFront behavior serves this app beneath /portal/.
  base: "/portal/",
  plugins: [react()],
  server: { host: "0.0.0.0", port: 5173 },
  preview: { host: "0.0.0.0", port: 4173 },
  build: {
    outDir: "dist",
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return "vendor-react";
          if (id.includes("node_modules/recharts/") || /node_modules\/d3-/.test(id)) return "vendor-charts";
          if (id.includes("node_modules/lucide-react/")) return "vendor-icons";
          return "vendor";
        },
      },
    },
  },
});
