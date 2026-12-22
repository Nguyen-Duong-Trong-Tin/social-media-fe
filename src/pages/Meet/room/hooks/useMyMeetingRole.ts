import { useRoomContext } from "@livekit/components-react";

import { hasHostRights, parseParticipantMeta } from "../../utils/roomMetadata";
import { useMeetingUi } from "../MeetingUiContext";
import { useMetadataText } from "./useParticipantState";

/** My role, which the host can change during the meeting. */
export function useMyMeetingRole() {
  const { join } = useMeetingUi();
  const { localParticipant } = useRoomContext();
  const metadata = useMetadataText(localParticipant);

  // There is no metadata before connecting
  const role = metadata ? parseParticipantMeta(metadata).role : join.role;
  return { role, isHost: role === "HOST", canModerate: hasHostRights(role) };
}
