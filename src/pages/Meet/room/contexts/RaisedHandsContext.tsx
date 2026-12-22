import { useRoomContext } from "@livekit/components-react";
import { RoomEvent } from "livekit-client";
import type { Participant, Room } from "livekit-client";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";

import { parseParticipantMeta } from "../../utils/roomMetadata";

const EVENTS = [
  RoomEvent.Connected,
  RoomEvent.Reconnected,
  RoomEvent.ParticipantConnected,
  RoomEvent.ParticipantDisconnected,
  RoomEvent.ParticipantMetadataChanged,
] as const;

const raisedAt = (participant: Participant) =>
  parseParticipantMeta(participant.metadata).handRaisedAt;

/** One string, so that nothing renders again while the order is the same. */
const readOrder = (room: Room) =>
  [room.localParticipant, ...room.remoteParticipants.values()]
    .map((participant) => ({
      identity: participant.identity,
      at: raisedAt(participant),
    }))
    .filter(({ at }) => at)
    .sort((a, b) => a.at! - b.at!)
    .map(({ identity }) => identity)
    .join(" ");

const RaisedHandsContext = createContext<string[]>([]);

export function RaisedHandsProvider({ children }: { children: ReactNode }) {
  const room = useRoomContext();
  const subscribe = useCallback(
    (onChange: () => void) => {
      EVENTS.forEach((event) => room.on(event, onChange));
      return () => {
        EVENTS.forEach((event) => room.off(event, onChange));
      };
    },
    [room],
  );
  const order = useSyncExternalStore(subscribe, () => readOrder(room));
  const identities = useMemo(() => (order ? order.split(" ") : []), [order]);

  return (
    <RaisedHandsContext.Provider value={identities}>
      {children}
    </RaisedHandsContext.Provider>
  );
}

/** Identities of the people with a raised hand, the first one first. */
// eslint-disable-next-line react-refresh/only-export-components
export const useRaisedHands = () => useContext(RaisedHandsContext);
