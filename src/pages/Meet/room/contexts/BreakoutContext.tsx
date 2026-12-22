import { useRoomContext } from "@livekit/components-react";
import { Button, Modal, notification } from "antd";
import { ConnectionState } from "livekit-client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";

import { useAuth } from "@/contexts/AuthContext";
import { useRealtime } from "@/contexts/RealtimeContext";
import { playChime } from "@/helpers/sound";
import { useMeetingEvent } from "@/hooks/useMeetingEvent";
import type {
  IBreakoutRoom,
  IBreakoutTarget,
} from "@/interfaces/meeting.interface";
import {
  closeBreakouts,
  getBreakouts,
  openBreakouts,
} from "@/services/meetingApi";

import { useCountdown } from "../hooks/useCountdown";
import { useMyMeetingRole } from "../hooks/useMyMeetingRole";
import { useMeetingUi } from "../MeetingUiContext";

const JOIN_AFTER_MS = 10_000;
const RETURN_AFTER_MS = 30_000;

/** Media to go on with in the next room. */
export interface MediaState {
  mic: boolean;
  camera: boolean;
}

/** Goes to a breakout room, or to the main room without a target. False when it failed. */
export type SwitchRoom = (
  target: IBreakoutTarget | null,
  media?: MediaState,
) => Promise<boolean>;

interface BreakoutValue {
  /** Open breakout rooms of the meeting. */
  rooms: IBreakoutRoom[];
  /** The one I am assigned to, unless it is closing or I am in it already. */
  mine: IBreakoutRoom | null;
  /** Seconds until I am taken back to the main room. */
  returnIn: number | null;
  isSwitching: boolean;
  enter: (target: IBreakoutTarget | null) => Promise<void>;
  reload: () => Promise<void>;
  open: (...args: OpenArguments) => Promise<void>;
  closeAll: () => Promise<void>;
}

type OpenArguments =
  Parameters<typeof openBreakouts> extends [string, ...infer Rest]
    ? Rest
    : never;

const BreakoutContext = createContext<BreakoutValue | undefined>(undefined);

interface BreakoutProviderProps {
  onSwitch: SwitchRoom;
  children: ReactNode;
}

/** Takes people to their breakout room and back. */
export function BreakoutProvider({
  onSwitch,
  children,
}: BreakoutProviderProps) {
  const room = useRoomContext();
  const { currentUser } = useAuth();
  const { connected } = useRealtime();
  const { code, breakout, isGuest } = useMeetingUi();
  const { isOrganizer } = useMyMeetingRole();
  const [notifications, notificationHolder] = notification.useNotification();
  const [rooms, setRooms] = useState<IBreakoutRoom[]>([]);
  const [pending, setPending] = useState<IBreakoutTarget | null>(null);
  const [joinAt, setJoinAt] = useState<number | null>(null);
  const [returnAt, setReturnAt] = useState<number | null>(null);
  const [isSwitching, setIsSwitching] = useState(false);
  const joinIn = useCountdown(joinAt);
  const returnIn = useCountdown(returnAt);
  const breakoutId = breakout?.id;

  const startReturning = useCallback(() => {
    // The event and the list may both tell it
    setReturnAt((old) => old ?? Date.now() + RETURN_AFTER_MS);
  }, []);

  const reload = useCallback(async () => {
    try {
      const loaded = await getBreakouts(code);
      setRooms(loaded);
      if (loaded.some(({ id, closing }) => closing && id === breakoutId)) {
        startReturning();
      }
    } catch {
      // The next event or connection loads them again
    }
  }, [code, breakoutId, startReturning]);

  // Also after reconnecting, as the events in between are lost
  useEffect(() => {
    if (!isGuest) reload();
  }, [connected, isGuest, reload]);

  const enter = useCallback(
    async (target: IBreakoutTarget | null) => {
      setPending(null);
      setJoinAt(null);
      setIsSwitching(true);
      const { isMicrophoneEnabled, isCameraEnabled } = room.localParticipant;
      // Before that the devices are off, whatever the user chose
      const isReady = room.state === ConnectionState.Connected;
      const isDone = await onSwitch(
        target,
        isReady
          ? { mic: isMicrophoneEnabled, camera: isCameraEnabled }
          : undefined,
      );
      if (!isDone) setIsSwitching(false);
    },
    [room, onSwitch],
  );

  useEffect(() => {
    if (joinIn === 0 && pending) enter(pending);
  }, [joinIn, pending, enter]);

  useEffect(() => {
    if (returnIn === 0) enter(null);
  }, [returnIn, enter]);

  useMeetingEvent(
    ["BREAKOUT_ASSIGNED", "BREAKOUT_CLOSED", "BREAKOUT_HELP_REQUESTED"],
    (event) => {
      if (event.meetingCode !== code) return;

      if (event.type === "BREAKOUT_ASSIGNED") {
        const { breakoutId: id, name, endsAt } = event.data;
        setPending({ id, name, endsAt });
        setJoinAt(Date.now() + JOIN_AFTER_MS);
        playChime("knock");
        reload();
      }

      if (event.type === "BREAKOUT_CLOSED") {
        setPending(null);
        setJoinAt(null);
        if (breakout) startReturning();
        reload();
      }

      if (event.type === "BREAKOUT_HELP_REQUESTED" && isOrganizer) {
        const {
          breakoutId: id,
          breakoutName: name,
          userId,
          fullName,
        } = event.data;
        const key = `breakout-help-${userId}`;
        const endsAt = rooms.find((open) => open.id === id)?.endsAt ?? null;
        playChime("knock");
        notifications.open({
          key,
          duration: 0,
          placement: "topRight",
          title: `${fullName} ở ${name} cần trợ giúp`,
          actions: id !== breakoutId && (
            <Button
              size="small"
              type="primary"
              onClick={() => {
                notifications.destroy(key);
                enter({ id, name, endsAt });
              }}
            >
              Tham gia phòng đó
            </Button>
          ),
        });
      }
    },
  );

  const mine =
    rooms.find(
      ({ id, closing, members }) =>
        !closing &&
        id !== breakoutId &&
        members.some(({ userId }) => userId === currentUser?.id),
    ) ?? null;

  const value = useMemo(
    () => ({
      rooms,
      mine,
      returnIn,
      isSwitching,
      enter,
      reload,
      open: async (...args: OpenArguments) =>
        setRooms(await openBreakouts(code, ...args)),
      closeAll: async () => {
        await closeBreakouts(code);
        await reload();
      },
    }),
    [rooms, mine, returnIn, isSwitching, enter, reload, code],
  );

  return (
    <BreakoutContext.Provider value={value}>
      {children}
      {notificationHolder}
      <Modal
        open={Boolean(pending)}
        title={`Bạn được chuyển vào ${pending?.name}`}
        closable={false}
        maskClosable={false}
        keyboard={false}
        okText="Tham gia ngay"
        cancelButtonProps={{ hidden: true }}
        onOk={() => pending && enter(pending)}
      >
        Tự động chuyển sau {joinIn} giây.
      </Modal>
    </BreakoutContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useBreakouts = () => {
  const context = useContext(BreakoutContext);
  if (!context) {
    throw new Error("useBreakouts must be used within BreakoutProvider");
  }
  return context;
};
