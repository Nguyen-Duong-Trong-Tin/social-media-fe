import { useRoomContext } from "@livekit/components-react";

import { hasHostRights, parseParticipantMeta } from "../../utils/roomMetadata";
import { useMeetingUi } from "../MeetingUiContext";
import { useMetadataText } from "./useParticipantState";

/** My role, which the host can change during the meeting. */
export function useMyMeetingRole() {
  const { join, breakout } = useMeetingUi();
  const { localParticipant } = useRoomContext();
  const metadata = useMetadataText(localParticipant);

  // There is no metadata before connecting
  const role = metadata ? parseParticipantMeta(metadata).role : join.role;
  const isOrganizer = hasHostRights(role);
  return {
    role,
    /** Has host rights in the meeting, whichever room I am in. */
    isOrganizer,
    /** The controls of the host act on the main room only. */
    isHost: role === "HOST" && !breakout,
    canModerate: isOrganizer && !breakout,
  };
}
