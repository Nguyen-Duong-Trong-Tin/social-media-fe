const URL_PATTERN = /(https?:\/\/[^\s<>"]+)/g;
/** Punctuation right after a link usually belongs to the sentence. */
const TRAILING_PATTERN = /[.,;:!?)\]}'’]+$/;

/** Plain text whose web addresses can be clicked. Never renders HTML. */
function LinkedText({ text }: { text: string }) {
  // With one group in the pattern, every second part is an address
  return text.split(URL_PATTERN).map((part, index) => {
    if (index % 2 === 0) return part;

    const trailing = TRAILING_PATTERN.exec(part)?.[0] ?? "";
    const url = part.slice(0, part.length - trailing.length);
    return (
      <span key={index}>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="break-all text-[#8ab4f8]! underline"
        >
          {url}
        </a>
        {trailing}
      </span>
    );
  });
}

export default LinkedText;
