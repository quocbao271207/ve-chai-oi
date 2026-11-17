import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { detectRecyclables, hasCredentials } from "./detect";

try {
  process.loadEnvFile(".env");
} catch {
  /* không có .env cũng được */
}

const app = express();
// Sau proxy của Render/Railway/Fly: lấy IP thật của người dùng cho giới hạn tần suất.
app.set("trust proxy", 1);
app.use(express.json({ limit: "12mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, ai: hasCredentials() });
});

// Giới hạn đơn giản theo IP khi deploy công khai: tránh người lạ dùng hết hạn mức khoá AI.
const RATE_MAX = Number(process.env.DETECT_RATE_MAX ?? 30); // số ảnh / cửa sổ
const RATE_WINDOW_MS = 10 * 60_000;
const hits = new Map<string, number[]>();

app.post("/api/detect", async (req, res) => {
  const ip = req.ip ?? "?";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    res.status(429).json({ error: "rate_limited" });
    return;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < RATE_WINDOW_MS)) hits.delete(k);

  const image: unknown = req.body?.image;
  if (typeof image !== "string" || !image.startsWith("data:image/")) {
    res.status(400).json({ error: "bad_image" });
    return;
  }
  if (!hasCredentials()) {
    res.status(503).json({ error: "no_key" });
    return;
  }
  try {
    const lang = req.body?.lang === "en" ? "en" : "vi";
    const result = await detectRecyclables(image, lang);
    res.json(result);
  } catch (e) {
    const err = e as Error & { status?: number };
    console.error("[detect]", err.status ?? "", err.message);
    res.status(502).json({ error: "ai_failed" });
  }
});

if (process.argv.includes("--prod")) {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const dist = path.resolve(here, "../dist");
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

const port = Number(process.env.PORT ?? 8787);
app.listen(port, () => {
  console.log(`API  http://localhost:${port}  (AI: ${hasCredentials() ? "bật" : "tắt — dùng ảnh mẫu/nhập tay"})`);
});
