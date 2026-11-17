import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: { exclude: ["onnxruntime-web"] },
  server: {
    port: 5173,
    proxy: { "/api": "http://localhost:8787" },
    // ml/ chứa hàng chục nghìn ảnh dataset — không cần theo dõi.
    watch: { ignored: ["**/ml/**", "**/.tmp/**"] },
  },
});
