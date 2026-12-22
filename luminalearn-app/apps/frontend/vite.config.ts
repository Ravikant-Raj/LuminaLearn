import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy: { "/api": "http://localhost:4000" } },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/@tiptap/") || id.includes("node_modules/prosemirror")) return "rich-editor";
          if (id.includes("node_modules/highlight.js/") || id.includes("node_modules/lowlight/")) return "syntax-highlighting";
          if (id.includes("node_modules/@supabase/")) return "supabase-client";
          if (id.includes("node_modules/react-router")) return "router";
          if (id.includes("node_modules/react/") || id.includes("node_modules/react-dom/")) return "react-vendor";
        },
      },
    },
  },
});
