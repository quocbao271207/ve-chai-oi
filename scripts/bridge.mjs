// Cầu nối nhận file từ trang JupyterLab của máy chủ GPU về máy này (chỉ nghe 127.0.0.1).
//   node scripts/bridge.mjs [port=8788] [origin=https://ws.gvlab.org]
// Trang gửi:  fetch("http://127.0.0.1:8788/upload?name=best.onnx", { method: "PUT", body: blob })
// File lưu vào ml/runs/gpu_inbox/<name>. Chỉ chấp nhận đúng ORIGIN đã khai báo, tên file an toàn.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const PORT = Number(process.argv[2] ?? 8788);
const ORIGIN = process.argv[3] ?? "https://ws.gvlab.org";
const DIR = path.resolve(import.meta.dirname, "../ml/runs/gpu_inbox");
fs.mkdirSync(DIR, { recursive: true });

const cors = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Methods": "PUT, GET, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Private-Network": "true",
};

http
  .createServer((req, res) => {
    if (req.headers.origin && req.headers.origin !== ORIGIN) {
      res.writeHead(403).end("origin");
      return;
    }
    if (req.method === "OPTIONS") {
      res.writeHead(204, cors).end();
      return;
    }
    const url = new URL(req.url, "http://x");
    if (req.method === "GET" && url.pathname === "/ping") {
      res.writeHead(200, cors).end("ok");
      return;
    }
    if (req.method === "PUT" && url.pathname === "/upload") {
      const name = (url.searchParams.get("name") ?? "").replace(/[^\w.\-]/g, "_");
      if (!name) {
        res.writeHead(400, cors).end("name");
        return;
      }
      const dest = path.join(DIR, name);
      const out = fs.createWriteStream(dest);
      let n = 0;
      req.on("data", (c) => (n += c.length));
      req.pipe(out);
      out.on("finish", () => {
        console.log(`saved ${dest} (${(n / 1e6).toFixed(1)} MB)`);
        res.writeHead(200, cors).end(String(n));
      });
      return;
    }
    res.writeHead(404, cors).end();
  })
  .listen(PORT, "127.0.0.1", () => console.log(`bridge on http://127.0.0.1:${PORT} ← ${ORIGIN} → ${DIR}`));
