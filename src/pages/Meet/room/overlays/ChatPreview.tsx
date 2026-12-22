import { AnimatePresence, motion } from "framer-motion";

import { useChat } from "../contexts/ChatContext";
import { useMeetingUi } from "../MeetingUiContext";

/** New message shown for a moment while the chat is closed. */
function ChatPreview() {
  const { preview } = useChat();
  const { setPanel } = useMeetingUi();

  return (
    <AnimatePresence>
      {preview && (
        <motion.button
          key={preview.id}
          type="button"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          onClick={() => setPanel("chat")}
          className="fixed right-4 bottom-22 z-30 w-72 cursor-pointer rounded-xl bg-white px-4 py-3 text-left text-[#202124] shadow-2xl"
        >
          <span className="block truncate text-sm font-medium">
            {preview.fullName}
          </span>
          <span className="line-clamp-2 text-sm break-words">
            {preview.content}
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export default ChatPreview;
