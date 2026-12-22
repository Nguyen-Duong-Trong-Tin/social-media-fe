/** Marks somebody without an account: anyone can choose any name. */
function GuestTag() {
  return (
    <span className="shrink-0 rounded bg-[#5f6368] px-1.5 text-[11px] leading-4.5 font-medium text-white [text-shadow:none]">
      Khách
    </span>
  );
}

export default GuestTag;
