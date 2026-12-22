/** Three bars that move while the person is speaking. */
function SoundWave({ active }: { active: boolean }) {
  return (
    <span aria-hidden className="flex h-3.5 items-center gap-0.5">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          style={{ animationDelay: `${delay}ms` }}
          className={`w-[3px] rounded-full bg-[#8ab4f8] ${active ? "h-full animate-pulse [animation-duration:600ms]" : "h-[3px]"}`}
        />
      ))}
    </span>
  );
}

export default SoundWave;
