import "@livekit/components-styles";

import { LiveKitRoom, VideoConference } from "@livekit/components-react";
import type { DisconnectReason } from "livekit-client";
import { useState } from "react";

import type { IMeetingDetail, IMeetingJoin } from "@/interfaces/meeting.interface";

import type { DeviceChoices } from "../hooks/useDeviceChoices";
import { copyJoinUrl } from "../utils/copyJoinUrl";
import MeetingReadyCard from "./overlays/MeetingReadyCard";

export interface MeetingRoomProps {
  meeting: IMeetingDetail;
  join: IMeetingJoin;
  choices: DeviceChoices;
  /** The user has just created this meeting to start it right away. */
  isInstant: boolean;
  onLeft: (reason?: DisconnectReason) => void;
}

// Temporary room, replaced in T23
function MeetingRoom({
  meeting,
  join,
  choices,
  isInstant,
  onLeft,
}: MeetingRoomProps) {
  const [showReady, setShowReady] = useState(isInstant);
  // The choices change while the user is in the room, but only the first ones matter here
  const [initial] = useState(() => {
    const isHost = join.role !== "PARTICIPANT";
    return {
      audio:
        choices.micEnabled && (meeting.allowMicrophone || isHost)
          ? { deviceId: choices.micId }
          : false,
      video:
        choices.cameraEnabled && (meeting.allowCamera || isHost)
          ? { deviceId: choices.cameraId }
          : false,
    };
  });

  return (
    <LiveKitRoom
      serverUrl={join.serverUrl}
      token={join.token}
      connect
      audio={initial.audio}
      video={initial.video}
      onDisconnected={onLeft}
      data-lk-theme="default"
      style={{ height: "100dvh" }}
    >
      <VideoConference />
      {showReady && (
        <MeetingReadyCard
          code={meeting.code}
          onAddPeople={() => copyJoinUrl(meeting.code)}
          onClose={() => setShowReady(false)}
        />
      )}
    </LiveKitRoom>
  );
}

export default MeetingRoom;
