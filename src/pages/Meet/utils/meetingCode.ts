const CODE_PATTERN = /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/;

export const isValidMeetingCode = (code: string) => CODE_PATTERN.test(code);

/**
 * Accepts a link containing /meet/<code>, or a code with or without dashes, in
 * any case and with extra spaces. Returns "xxx-xxxx-xxx", or null.
 */
export const normalizeMeetingCode = (input: string): string | null => {
  const text = input.trim();
  const fromLink = /\/meet\/([^/?#\s]+)/i.exec(text);
  const letters = (fromLink ? fromLink[1] : text)
    .replace(/[\s-]/g, "")
    .toLowerCase();

  if (!/^[a-z]{10}$/.test(letters)) return null;
  return `${letters.slice(0, 3)}-${letters.slice(3, 7)}-${letters.slice(7)}`;
};

export const buildJoinUrl = (code: string) =>
  `${window.location.origin}/meet/${code}`;

const copyWithTextarea = (text: string) => {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  // Inside the open dialog if there is one, whose focus trap would take the focus back
  const parent =
    document.activeElement?.closest('[role="dialog"]') ?? document.body;
  parent.appendChild(textarea);
  textarea.select();
  try {
    return document.execCommand("copy");
  } finally {
    textarea.remove();
  }
};

/** Resolves to whether the text was copied. */
export const copyToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // No clipboard on plain http, or the permission was refused
    return copyWithTextarea(text);
  }
};
