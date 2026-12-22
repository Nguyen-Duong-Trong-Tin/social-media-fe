import { useRoomContext } from "@livekit/components-react";
import { RoomEvent } from "livekit-client";
import type { Participant, RemoteParticipant } from "livekit-client";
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

import { EMOJIS } from "../../utils/emojis";
import { decodeData, encodeData } from "../../utils/roomData";
import { hasHostRights, parseParticipantMeta } from "../../utils/roomMetadata";
import { useMeetingRoomState } from "../hooks/useMeetingRoomState";

const REACTION_TOPIC = "reaction";
const MIN_INTERVAL_MS = 500;
const VISIBLE_MS = 4000;
const MAX_VISIBLE = 40;

export interface Reaction {
  id: number;
  emoji: string;
  identity: string;
  name: string;
}

interface ReactionsValue {
  reactions: Reaction[];
  isBarOpen: boolean;
  toggleBar: () => void;
  react: (emoji: string) => void;
}

const ReactionsContext = createContext<ReactionsValue | undefined>(undefined);

export function ReactionsProvider({ children }: { children: ReactNode }) {
  const room = useRoomContext();
  const { settings } = useMeetingRoomState();
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [isBarOpen, setIsBarOpen] = useState(false);
  const lastSentAt = useRef(0);
  const nextId = useRef(0);
  const allowReactions = useRef(settings.allowReactions);

  useEffect(() => {
    allowReactions.current = settings.allowReactions;
  }, [settings.allowReactions]);

  const show = useCallback((participant: Participant, emoji: string) => {
    const meta = parseParticipantMeta(participant.metadata, participant.name);
    if (!allowReactions.current && !hasHostRights(meta.role)) return;

    const id = nextId.current++;
    const reaction = {
      id,
      emoji,
      identity: participant.identity,
      name: participant.isLocal ? "Bạn" : meta.fullName,
    };
    setReactions((old) => [...old, reaction].slice(-MAX_VISIBLE));
    window.setTimeout(
      () => setReactions((old) => old.filter((item) => item.id !== id)),
      VISIBLE_MS,
    );
  }, []);

  useEffect(() => {
    const handleData = (
      payload: Uint8Array,
      participant?: RemoteParticipant,
      _kind?: unknown,
      topic?: string,
    ) => {
      if (topic !== REACTION_TOPIC || !participant) return;

      // The name comes from the participant: the payload could claim to be anyone
      const emoji = decodeData<{ emoji: string }>(payload)?.emoji;
      if (emoji && EMOJIS.includes(emoji)) show(participant, emoji);
    };
    room.on(RoomEvent.DataReceived, handleData);
    return () => {
      room.off(RoomEvent.DataReceived, handleData);
    };
  }, [room, show]);

  const react = useCallback(
    (emoji: string) => {
      const now = Date.now();
      if (now - lastSentAt.current < MIN_INTERVAL_MS) return;
      lastSentAt.current = now;

      const { localParticipant } = room;
      const { userId, fullName } = parseParticipantMeta(
        localParticipant.metadata,
        localParticipant.name,
      );
      show(localParticipant, emoji);
      localParticipant
        .publishData(encodeData({ emoji, userId, fullName, sentAt: now }), {
          reliable: false,
          topic: REACTION_TOPIC,
        })
        .catch(() => undefined);
    },
    [room, show],
  );

  const value = useMemo(
    () => ({
      reactions,
      isBarOpen,
      toggleBar: () => setIsBarOpen((open) => !open),
      react,
    }),
    [reactions, isBarOpen, react],
  );

  return (
    <ReactionsContext.Provider value={value}>
      {children}
    </ReactionsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useReactions = () => {
  const context = useContext(ReactionsContext);
  if (!context) {
    throw new Error("useReactions must be used within ReactionsProvider");
  }
  return context;
};
