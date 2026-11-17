import { currentLang, t } from "../i18n";

const loc = () => (currentLang() === "vi" ? "vi-VN" : "en-US");
const dec = (s: string) => (currentLang() === "vi" ? s.replace(".", ",") : s);

export const num = (n: number) => new Intl.NumberFormat(loc()).format(Math.round(n));

/** Tiền VNĐ: vi "12.500đ", en "₫12,500". */
export const vnd = (n: number) => (currentLang() === "vi" ? `${num(n)}đ` : `₫${num(n)}`);

/** 12.500 -> "12,5k", 950 -> "950đ" */
export const vndShort = (n: number) => {
  if (n < 1000) return currentLang() === "vi" ? `${Math.round(n / 10) * 10}đ` : `₫${Math.round(n / 10) * 10}`;
  const k = n / 1000;
  return dec(`${k >= 100 ? Math.round(k) : Math.round(k * 10) / 10}k`);
};

export const kg = (n: number) => (n < 1 ? `${Math.round(n * 1000)}g` : `${dec((Math.round(n * 10) / 10).toString())}kg`);

export const km = (m: number) => (m < 1000 ? `${Math.round(m / 10) * 10}m` : `${dec((Math.round(m / 100) / 10).toString())}km`);

export const minutes = (min: number) =>
  min < 60 ? t("{n} phút", { n: Math.round(min) }) : `${Math.floor(min / 60)}${currentLang() === "vi" ? "g" : "h"}${String(Math.round(min % 60)).padStart(2, "0")}`;

export function timeAgo(ts: number, now = Date.now()) {
  const s = Math.max(0, (now - ts) / 1000);
  if (s < 60) return t("vừa xong");
  if (s < 3600) return t("{n} phút trước", { n: Math.floor(s / 60) });
  if (s < 86400) return t("{n} giờ trước", { n: Math.floor(s / 3600) });
  return t("{n} ngày trước", { n: Math.floor(s / 86400) });
}

export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 11) return t("Chào buổi sáng");
  if (h < 14) return t("Chào buổi trưa");
  if (h < 18) return t("Chào buổi chiều");
  return t("Chào buổi tối");
}

export const decimal = (n: number, digits = 1) => dec(n.toFixed(digits));
