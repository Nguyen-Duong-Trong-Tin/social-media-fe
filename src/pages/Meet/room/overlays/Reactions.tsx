import { AnimatePresence, motion } from "framer-motion";

import { EMOJIS } from "../../utils/emojis";
import { useReactions } from "../contexts/ReactionsContext";
import { useCanReact } from "../hooks/useCanReact";

/** Emojis flying up in the bottom left corner. */
export function FlyingReactions() {
  const { reactions } = useReactions();

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      <AnimatePresence>
        {reactions.map(({ id, emoji, name }) => (
          <motion.div
            key={id}
            data-reaction={emoji}
            initial={{ opacity: 0, y: 0, scale: 0.5 }}
            animate={{ opacity: [0, 1, 1, 0], y: -420, scale: 1 }}
            transition={{ duration: 3.8, ease: "easeOut" }}
            // Side by side, so several at once do not cover each other
            style={{ left: 24 + (id % 6) * 44 }}
            className="absolute bottom-4 flex flex-col items-center gap-1"
          >
            <span className="text-4xl">{emoji}</span>
            <span className="max-w-32 truncate rounded-full bg-black/70 px-2 py-0.5 text-xs">
              {name}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Row of emojis above the control bar. */
export function ReactionBar() {
  const { isBarOpen, react } = useReactions();
  const canReact = useCanReact();
  if (!isBarOpen || !canReact) return null;

  return (
    <div
      role="toolbar"
      aria-label="Biểu tượng cảm xúc"
      className="mx-auto mt-3 flex max-w-full shrink-0 gap-1 overflow-x-auto rounded-full bg-[#2d2e30] px-3 py-1.5"
    >
      {EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          aria-label={`Gửi ${emoji}`}
          onClick={() => react(emoji)}
          className="size-10 shrink-0 cursor-pointer rounded-full text-2xl transition-transform hover:scale-115 hover:bg-white/10"
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
