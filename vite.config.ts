import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * Offline: sau khi build, ghi danh sách mọi file trong dist/assets + ảnh mẫu vào precache-manifest.json
 * và đóng dấu phiên bản vào sw.js — service worker tải trước tất cả để app chạy được khi mất mạng.
 */
function offlinePrecache(): Plugin {
  let outDir = "dist";
  return {
    name: "vechai-offline-precache",
    apply: "build",
    configResolved(c) {
      outDir = path.resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      const list = (dir: string, prefix: string): string[] =>
        fs.existsSync(dir)
          ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? list(path.join(dir, e.name), `${prefix}${e.name}/`) : [`${prefix}${e.name}`]))
          : [];
      // Bỏ font .woff đời cũ (trình duyệt hiện đại dùng .woff2). Phần nặng nhất là runtime WASM của AI trên máy.
      const files = [...list(path.join(outDir, "assets"), "/assets/").filter((f) => !f.endsWith(".woff")), ...list(path.join(outDir, "samples"), "/samples/").filter((f) => /\.(jpe?g|png|webp)$/i.test(f))];
      fs.writeFileSync(path.join(outDir, "precache-manifest.json"), JSON.stringify(files));
      const sw = path.join(outDir, "sw.js");
      if (fs.existsSync(sw)) fs.writeFileSync(sw, fs.readFileSync(sw, "utf8").replace("__BUILD_ID__", Date.now().toString(36)));
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), offlinePrecache()],
  optimizeDeps: { exclude: ["onnxruntime-web"] },
  server: {
    port: 5173,
    proxy: { "/api": "http://localhost:8787" },
    // ml/ chứa hàng chục nghìn ảnh dataset — không cần theo dõi.
    watch: { ignored: ["**/ml/**", "**/.tmp/**"] },
  },
});
