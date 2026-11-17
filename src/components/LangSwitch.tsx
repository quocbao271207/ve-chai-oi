import { LANGS, useLang } from "../i18n";
import { cx } from "./ui";

export function LangSwitch({ dark = false, className }: { dark?: boolean; className?: string }) {
  const lang = useLang((s) => s.lang);
  const setLang = useLang((s) => s.setLang);
  return (
    <div className={cx("inline-flex p-1 rounded-full gap-0.5", dark ? "bg-white/10" : "bg-paper-2", className)}>
      {LANGS.map((l) => (
        <button
          key={l.id}
          onClick={() => setLang(l.id)}
          aria-pressed={lang === l.id}
          title={l.label}
          className={cx(
            "h-8 px-3 rounded-full text-[12px] font-bold transition",
            lang === l.id ? (dark ? "bg-white text-brand-800" : "bg-white text-ink shadow-[var(--shadow-card)]") : dark ? "text-white/75" : "text-ink-3",
          )}
        >
          {l.id.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
