import { useRoomContext } from "@livekit/components-react";
import { RoomEvent } from "livekit-client";
import type { RemoteParticipant } from "livekit-client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";

import { playChime } from "@/helpers/sound";
import type { IMeetingMessage } from "@/interfaces/meeting.interface";
import {
  deleteMeetingMessage,
  getMeetingMessages,
  sendMeetingMessage,
} from "@/services/meetingApi";

import { decodeData } from "../../utils/roomData";
import { useMeetingUi } from "../MeetingUiContext";

const CHAT_TOPIC = "chat";
const PREVIEW_MS = 3000;

type ChatData =
  | { type: "MESSAGE_CREATED"; data: IMeetingMessage }
  | { type: "MESSAGE_DELETED"; data: { id: number } };

interface ChatValue {
  messages: IMeetingMessage[];
  /** Messages of others since the panel was closed. */
  unread: number;
  /** New message to show for a moment while the panel is closed. */
  preview: IMeetingMessage | null;
  send: (content: string) => Promise<void>;
  remove: (id: number) => Promise<void>;
}

const ChatContext = createContext<ChatValue | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
  const room = useRoomContext();
  const { code, panel, isGuest } = useMeetingUi();
  const [messages, setMessages] = useState<IMeetingMessage[]>([]);
  const [unread, setUnread] = useState(0);
  const [preview, setPreview] = useState<IMeetingMessage | null>(null);
  const isOpen = panel === "chat";
  const latestIsOpen = useRef(isOpen);
  /** Ids already shown or deleted, as the same message arrives in several ways. */
  const seenIds = useRef(new Set<number>());

  useEffect(() => {
    latestIsOpen.current = isOpen;
    if (isOpen) {
      setUnread(0);
      setPreview(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!preview) return;

    const timeout = window.setTimeout(() => setPreview(null), PREVIEW_MS);
    return () => window.clearTimeout(timeout);
  }, [preview]);

  /** Returns the ones that are new. */
  const add = useCallback((incoming: IMeetingMessage[]) => {
    const added = incoming.filter(({ id }) => !seenIds.current.has(id));
    if (!added.length) return added;

    added.forEach(({ id }) => seenIds.current.add(id));
    setMessages((old) => [...old, ...added].sort((a, b) => a.id - b.id));
    return added;
  }, []);

  const drop = useCallback((id: number) => {
    seenIds.current.add(id);
    setMessages((old) => old.filter((message) => message.id !== id));
    setPreview((old) => (old?.id === id ? null : old));
  }, []);

  useEffect(() => {
    if (isGuest) return;

    let ignore = false;
    const load = () => {
      getMeetingMessages(code)
        .then((history) => {
          if (!ignore) add(history);
        })
        .catch(() => undefined);
    };

    const handleData = (
      payload: Uint8Array,
      participant?: RemoteParticipant,
      _kind?: unknown,
      topic?: string,
    ) => {
      // Real messages come from the server: anyone in the room can publish on this topic
      if (topic !== CHAT_TOPIC || participant) return;

      const event = decodeData<ChatData>(payload);
      if (event?.type === "MESSAGE_DELETED") drop(event.data.id);
      if (event?.type !== "MESSAGE_CREATED") return;

      const [message] = add([event.data]);
      const isMine =
        event.data.userId ===
        Number(room.localParticipant.identity.replace("user-", ""));
      if (!message || isMine || latestIsOpen.current) return;

      setUnread((count) => count + 1);
      setPreview(message);
      playChime("message");
    };

    load();
    room.on(RoomEvent.DataReceived, handleData);
    // Messages sent while the connection was down are only in the history
    room.on(RoomEvent.Connected, load);
    room.on(RoomEvent.Reconnected, load);
    return () => {
      ignore = true;
      room.off(RoomEvent.DataReceived, handleData);
      room.off(RoomEvent.Connected, load);
      room.off(RoomEvent.Reconnected, load);
    };
  }, [room, code, isGuest, add, drop]);

  const send = useCallback(
    async (content: string) => {
      add([await sendMeetingMessage(code, content)]);
    },
    [code, add],
  );

  const remove = useCallback(
    async (id: number) => {
      await deleteMeetingMessage(code, id);
      drop(id);
    },
    [code, drop],
  );

  const value = useMemo(
    () => ({ messages, unread, preview, send, remove }),
    [messages, unread, preview, send, remove],
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChat must be used within ChatProvider");
  }
  return context;
};
