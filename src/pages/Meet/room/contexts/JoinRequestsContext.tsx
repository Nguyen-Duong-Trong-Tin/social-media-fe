import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { toast } from "react-toastify";

import { useRealtime } from "@/contexts/RealtimeContext";
import { playChime } from "@/helpers/sound";
import { useMeetingEvent } from "@/hooks/useMeetingEvent";
import {
  approveAllJoinRequests,
  approveGuest,
  approveJoinRequest,
  denyGuest,
  denyJoinRequest,
  getGuestRequests,
  getJoinRequests,
} from "@/services/meetingApi";

import { getMeetingErrorMessage } from "../../utils/meetingError";
import { useMyMeetingRole } from "../hooks/useMyMeetingRole";
import { useMeetingUi } from "../MeetingUiContext";

/** Either a user or a guest, the id of the other is null. */
interface PersonIds {
  userId: number | null;
  guestRequestId: number | null;
}

export interface WaitingPerson extends PersonIds {
  fullName: string;
  avatar: string | null;
}

interface JoinRequestsValue {
  /** People waiting to enter. Always empty for those who cannot let them in. */
  requests: WaitingPerson[];
  approve: (person: WaitingPerson) => Promise<void>;
  deny: (person: WaitingPerson) => Promise<void>;
  approveAll: () => Promise<void>;
}

const JoinRequestsContext = createContext<JoinRequestsValue | undefined>(
  undefined,
);

const isSame = (a: PersonIds, b: PersonIds) =>
  a.userId === b.userId && a.guestRequestId === b.guestRequestId;

const loadWaiting = async (code: string): Promise<WaitingPerson[]> => {
  const [users, guests] = await Promise.all([
    getJoinRequests(code),
    getGuestRequests(code),
  ]);
  return [
    ...users.map(({ userId, fullName, avatar }) => ({
      userId,
      guestRequestId: null,
      fullName,
      avatar,
    })),
    ...guests.map(({ id, displayName }) => ({
      userId: null,
      guestRequestId: id,
      fullName: displayName,
      avatar: null,
    })),
  ];
};

export function JoinRequestsProvider({ children }: { children: ReactNode }) {
  const { code } = useMeetingUi();
  const { isOrganizer } = useMyMeetingRole();
  const { connected } = useRealtime();
  const [requests, setRequests] = useState<WaitingPerson[]>([]);

  const load = useCallback(async () => {
    try {
      setRequests(await loadWaiting(code));
    } catch {
      // The next event or reconnection loads them again
    }
  }, [code]);

  // Also after reconnecting, as the events in between are lost
  useEffect(() => {
    if (isOrganizer) {
      load();
    } else {
      setRequests([]);
    }
  }, [isOrganizer, connected, load]);

  const drop = (ids: PersonIds) =>
    setRequests((old) => old.filter((request) => !isSame(request, ids)));

  useMeetingEvent(
    ["JOIN_REQUEST_CREATED", "JOIN_REQUEST_CANCELED", "JOIN_REQUEST_RESOLVED"],
    (event) => {
      if (event.meetingCode !== code || !isOrganizer) return;

      if (event.type !== "JOIN_REQUEST_CREATED") {
        drop(event.data);
        return;
      }

      const { userId, guestRequestId, fullName, avatar } = event.data;
      const person = { userId, guestRequestId, fullName, avatar };
      setRequests((old) => [
        ...old.filter((request) => !isSame(request, person)),
        person,
      ]);
      playChime("knock");
    },
  );

  const run = useCallback(
    async (action: () => Promise<unknown>) => {
      try {
        await action();
      } catch (error) {
        toast.error(
          getMeetingErrorMessage(error, "Không xử lý được yêu cầu tham gia"),
        );
      }
      // Another host may have answered some of them at the same time
      await load();
    },
    [load],
  );

  const value = useMemo(
    () => ({
      requests,
      approve: ({ userId, guestRequestId }: WaitingPerson) =>
        run(() =>
          guestRequestId !== null
            ? approveGuest(code, guestRequestId)
            : approveJoinRequest(code, userId ?? 0),
        ),
      deny: ({ userId, guestRequestId }: WaitingPerson) =>
        run(() =>
          guestRequestId !== null
            ? denyGuest(code, guestRequestId)
            : denyJoinRequest(code, userId ?? 0),
        ),
      approveAll: () =>
        run(() =>
          Promise.all([
            approveAllJoinRequests(code),
            ...requests.flatMap(({ guestRequestId }) =>
              guestRequestId !== null
                ? [approveGuest(code, guestRequestId)]
                : [],
            ),
          ]),
        ),
    }),
    [requests, run, code],
  );

  return (
    <JoinRequestsContext.Provider value={value}>
      {children}
    </JoinRequestsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useJoinRequests = () => {
  const context = useContext(JoinRequestsContext);
  if (!context) {
    throw new Error("useJoinRequests must be used within JoinRequestsProvider");
  }
  return context;
};
