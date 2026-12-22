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
import type { IMeetingJoinRequest } from "@/interfaces/meeting.interface";
import {
  approveAllJoinRequests,
  approveJoinRequest,
  denyJoinRequest,
  getJoinRequests,
} from "@/services/meetingApi";

import { getMeetingErrorMessage } from "../../utils/meetingError";
import { useMyMeetingRole } from "../hooks/useMyMeetingRole";
import { useMeetingUi } from "../MeetingUiContext";

interface JoinRequestsValue {
  /** People waiting to enter. Always empty for those who cannot let them in. */
  requests: IMeetingJoinRequest[];
  approve: (userId: number) => Promise<void>;
  deny: (userId: number) => Promise<void>;
  approveAll: () => Promise<void>;
}

const JoinRequestsContext = createContext<JoinRequestsValue | undefined>(
  undefined,
);

export function JoinRequestsProvider({ children }: { children: ReactNode }) {
  const { code } = useMeetingUi();
  const { isOrganizer } = useMyMeetingRole();
  const { connected } = useRealtime();
  const [requests, setRequests] = useState<IMeetingJoinRequest[]>([]);

  const load = useCallback(async () => {
    try {
      setRequests(await getJoinRequests(code));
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

  const drop = (userId: number) =>
    setRequests((old) => old.filter((request) => request.userId !== userId));

  useMeetingEvent(
    ["JOIN_REQUEST_CREATED", "JOIN_REQUEST_CANCELED", "JOIN_REQUEST_RESOLVED"],
    (event) => {
      if (event.meetingCode !== code || !isOrganizer) return;

      if (event.type !== "JOIN_REQUEST_CREATED") {
        drop(event.data.userId);
        return;
      }

      const { userId, fullName, avatar, requestedAt } = event.data;
      if (userId === null) return;
      setRequests((old) => [
        ...old.filter((request) => request.userId !== userId),
        { userId, fullName, avatar, requestedAt, status: "PENDING" },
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
      approve: (userId: number) => run(() => approveJoinRequest(code, userId)),
      deny: (userId: number) => run(() => denyJoinRequest(code, userId)),
      approveAll: () => run(() => approveAllJoinRequests(code)),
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
