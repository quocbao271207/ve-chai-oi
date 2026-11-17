import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Bản build: đăng ký service worker để app + model AI trên máy dùng được khi mất mạng.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* trình duyệt chặn SW (chế độ riêng tư…) — app vẫn chạy online */
    });
  });
}
