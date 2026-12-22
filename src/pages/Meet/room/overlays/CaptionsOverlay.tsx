import { useCaptions } from "../contexts/CaptionsContext";
import type { CaptionSize } from "../contexts/captionPrefs";

const SIZES: Record<CaptionSize, string> = {
  small: "text-sm",
  medium: "text-lg",
  large: "text-2xl",
};
const MAX_SHOWN = 160;

/** The end of a long text, cut between words: that is what is being said now. */
const getTail = (text: string) => {
  if (text.length <= MAX_SHOWN) return text;
  const tail = text.slice(-MAX_SHOWN);
  return `…${tail.slice(tail.indexOf(" ") + 1)}`;
};

function CaptionsOverlay() {
  const { isActive, isShown, lines, prefs } = useCaptions();
  if (!isActive || !isShown || !lines.length) return null;

  return (
    <div
      role="log"
      aria-label="Phụ đề"
      className={`pointer-events-none absolute inset-x-4 bottom-4 z-20 mx-auto flex max-w-3xl flex-col gap-1 rounded-lg bg-black/75 px-4 py-3 leading-snug ${SIZES[prefs.size]}`}
    >
      {lines.map(({ key, name, text, isFading }) => (
        <p
          key={key}
          className={`m-0 break-words transition-opacity duration-500 ${
            isFading ? "opacity-0" : ""
          }`}
        >
          <span className="mr-2 font-medium text-[#8ab4f8]">{name}</span>
          {getTail(text)}
        </p>
      ))}
    </div>
  );
}

export default CaptionsOverlay;
