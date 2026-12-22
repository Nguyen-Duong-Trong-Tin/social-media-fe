import { useRoomInfo } from "@livekit/components-react";
import { useMemo } from "react";

import { parseRoomMetadata } from "../../utils/roomMetadata";
import { useMeetingUi } from "../MeetingUiContext";

/** Settings, recording and captions of the meeting, the same for everyone in the room. */
export function useMeetingRoomState() {
  const { meeting, join, breakout } = useMeetingUi();
  const { metadata } = useRoomInfo();

  return useMemo(
    () =>
      parseRoomMetadata(metadata, {
        meetingId: meeting.id,
        code: meeting.code,
        sessionId: join.sessionId,
        title: meeting.title,
        settings: {
          accessType: meeting.accessType,
          allowScreenShare: meeting.allowScreenShare,
          allowChat: meeting.allowChat,
          allowReactions: meeting.allowReactions,
          allowMicrophone: meeting.allowMicrophone,
          allowCamera: meeting.allowCamera,
          muteOnEntry: meeting.muteOnEntry,
          allowGuests: meeting.allowGuests,
        },
        recording: {
          active: meeting.recordingActive && !breakout,
          recordingId: null,
          startedByName: null,
        },
        captions: { active: false },
        transcript: { active: false },
        notes: { active: false },
      }),
    [metadata, meeting, join, breakout],
  );
}
