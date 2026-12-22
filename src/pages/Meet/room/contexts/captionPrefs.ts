const PREFS_KEY = "edumeet-captions";

export type CaptionSize = "small" | "medium" | "large";
export type CaptionLang = "vi-VN" | "en-US";

export interface CaptionPrefs {
  size: CaptionSize;
  /** Language I speak. */
  lang: CaptionLang;
}

export const CAPTION_SIZES: { value: CaptionSize; label: string }[] = [
  { value: "small", label: "Nhỏ" },
  { value: "medium", label: "Vừa" },
  { value: "large", label: "Lớn" },
];

export const CAPTION_LANGS: { value: CaptionLang; label: string }[] = [
  { value: "vi-VN", label: "Tiếng Việt" },
  { value: "en-US", label: "Tiếng Anh" },
];

export const readCaptionPrefs = (): CaptionPrefs => {
  let saved: Partial<CaptionPrefs> = {};
  try {
    saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "{}");
  } catch {
    // The defaults will do
  }
  return {
    size:
      CAPTION_SIZES.find(({ value }) => value === saved.size)?.value ??
      "medium",
    lang:
      CAPTION_LANGS.find(({ value }) => value === saved.lang)?.value ?? "vi-VN",
  };
};

export const saveCaptionPrefs = (prefs: CaptionPrefs) =>
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
