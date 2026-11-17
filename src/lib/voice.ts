import { currentLang } from "../i18n";

/** Đọc to bằng Web Speech API — giúp các cô chú lớn tuổi không phải đọc chữ nhỏ khi đang đi đường. */
export function speak(text: string) {
  try {
    const synth = window.speechSynthesis;
    if (!synth) return false;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const lang = currentLang() === "vi" ? "vi-VN" : "en-US";
    u.lang = lang;
    const voice = synth.getVoices().find((v) => v.lang?.toLowerCase().startsWith(lang.slice(0, 2)));
    if (voice) u.voice = voice;
    u.rate = currentLang() === "vi" ? 0.95 : 1;
    synth.speak(u);
    return true;
  } catch {
    return false;
  }
}

export const voiceSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;
