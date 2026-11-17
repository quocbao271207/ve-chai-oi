// Service worker: app chạy được KHI MẤT MẠNG sau lần mở đầu tiên.
// - Cài đặt: tải trước toàn bộ bundle (danh sách do build sinh ra), model YOLO và ảnh mẫu.
// - Điều hướng: mạng trước, mất mạng → index.html đã lưu (SPA).
// - Tài nguyên tĩnh: cache trước. /api và bản đồ nền (tile) luôn đi mạng.
const VERSION = "__BUILD_ID__";
const CACHE = `vechai-${VERSION}`;
const CORE = ["/", "/index.html", "/manifest.webmanifest", "/logo.svg", "/models/vechai-yolo.json", "/models/vechai-yolo.onnx"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      let assets = [];
      try {
        assets = await (await fetch("/precache-manifest.json", { cache: "no-store" })).json();
      } catch {
        /* dev: không có manifest */
      }
      // Từng file một: một file lỗi không làm hỏng cả lần cài.
      await Promise.all([...CORE, ...assets].map((u) => cache.add(u).catch(() => undefined)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith("vechai-") && k !== CACHE) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("/index.html", copy));
          return res;
        })
        .catch(async () => (await caches.match("/index.html", { ignoreVary: true })) || Response.error()),
    );
    return;
  }

  event.respondWith(
    // ignoreVary: script module gửi kèm Origin, server trả "Vary: Origin" → nếu không bỏ qua sẽ trượt cache khi offline.
    caches.match(req, { ignoreVary: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/samples/") || url.pathname.startsWith("/models/"))) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
