import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import type { ICallee } from "@/interfaces/meeting.interface";
import { getMeetingErrorMessage } from "@/pages/Meet/utils/meetingError";
import { createInstantCall } from "@/services/meetingApi";

/** Passed to the meeting page, which calls these people once the caller is in the room. */
export interface CallState {
  callees: ICallee[];
}

/** Creates a meeting and calls people into it. */
export function useStartCall() {
  const navigate = useNavigate();
  const [isStarting, setIsStarting] = useState(false);

  const startCall = useCallback(
    async (callees: ICallee[]) => {
      setIsStarting(true);
      try {
        const userIds = callees.map(({ id }) => id);
        const { code } = await createInstantCall({ userIds });
        const state: CallState = { callees };
        navigate(`/meet/${code}?autojoin=1&ring=${userIds.join(",")}`, {
          state,
        });
      } catch (error) {
        toast.error(getMeetingErrorMessage(error, "Không gọi được"));
      } finally {
        setIsStarting(false);
      }
    },
    [navigate],
  );

  return { startCall, isStarting };
}
