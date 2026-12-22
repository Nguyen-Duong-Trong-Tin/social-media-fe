import { useRoomContext } from "@livekit/components-react";
import { useState } from "react";
import { toast } from "react-toastify";

import { setHand } from "@/services/meetingApi";

import { getMeetingErrorMessage } from "../../utils/meetingError";
import { useRaisedHands } from "../contexts/RaisedHandsContext";
import { useMeetingUi } from "../MeetingUiContext";

/** My raised hand. */
export function useHand() {
  const { code } = useMeetingUi();
  const { localParticipant } = useRoomContext();
  const raised = useRaisedHands().includes(localParticipant.identity);
  const [busy, setBusy] = useState(false);

  const toggleHand = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await setHand(code, !raised);
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không giơ tay được"));
    } finally {
      setBusy(false);
    }
  };

  return { raised, toggleHand };
}
