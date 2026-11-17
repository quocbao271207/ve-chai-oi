import { create } from "zustand";
import { persist } from "zustand/middleware";
import { EN } from "./en";

/**
 * i18n gọn nhẹ: chuỗi nguồn là TIẾNG VIỆT, từ điển các ngôn ngữ khác khoá theo đúng chuỗi đó.
 *   const t = useT();  t("Còn {n} Hạt", { n: 80 })
 * Thiếu bản dịch → hiện tiếng Việt (và cảnh báo trong dev).
 */
export type Lang = "vi" | "en";
export type Vars = Record<string, string | number>;

export const LANGS: { id: Lang; label: string; flag: string }[] = [
  { id: "vi", label: "Tiếng Việt", flag: "🇻🇳" },
  { id: "en", label: "English", flag: "🇬🇧" },
];

const DICTS: Record<Lang, Record<string, string>> = { vi: {}, en: EN };

const browserLang = (): Lang => {
  try {
    return navigator.language?.toLowerCase().startsWith("vi") ? "vi" : "en";
  } catch {
    return "vi";
  }
};

export const useLang = create<{ lang: Lang; setLang: (l: Lang) => void }>()(
  persist((set) => ({ lang: browserLang(), setLang: (lang) => set({ lang }) }), { name: "vechai-lang" }),
);

const warned = new Set<string>();

export function translate(lang: Lang, s: string, vars?: Vars) {
  let out = s;
  if (lang !== "vi") {
    const hit = DICTS[lang][s];
    if (hit !== undefined) out = hit;
    else if (import.meta.env.DEV && !warned.has(s) && /[a-zà-ỹđ]{2,}/i.test(s.replace(/\{\w+\}/g, ""))) {
      warned.add(s);
      console.warn(`[i18n:${lang}] missing:`, JSON.stringify(s));
    }
  }
  if (vars)
    out = out.replace(/\{(\w+)\}/g, (m, k) => {
      if (!(k in vars)) return m;
      const v = String(vars[k]);
      // Tên/nhãn có trong từ điển (vd. "Cô Lan" → "Ms. Lan") cũng được dịch khi chèn vào câu.
      return lang !== "vi" && DICTS[lang][v] !== undefined ? DICTS[lang][v] : v;
    });
  return out;
}

/** Dùng ngoài React (store, format…). */
export const t = (s: string, vars?: Vars) => translate(useLang.getState().lang, s, vars);
export const currentLang = () => useLang.getState().lang;

/** Hook cho component — tự render lại khi đổi ngôn ngữ. */
export function useT() {
  const lang = useLang((s) => s.lang);
  return (s: string, vars?: Vars) => translate(lang, s, vars);
}
