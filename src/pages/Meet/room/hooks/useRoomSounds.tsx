import { useRoomContext } from "@livekit/components-react";
import { Button } from "antd";
import { RoomEvent } from "livekit-client";
import type { Participant } from "livekit-client";
import { useEffect, useRef } from "react";
import { toast } from "react-toastify";

import { playChime } from "@/helpers/sound";

import { parseParticipantMeta } from "../../utils/roomMetadata";
import { useMeetingUi } from "../MeetingUiContext";
import { useMyMeetingRole } from "./useMyMeetingRole";

/** In bigger meetings somebody comes and goes all the time. */
const MAX_PEOPLE_FOR_SOUNDS = 8;

/** Sounds for people coming and going, and news of raised hands for the hosts. */
export function useRoomSounds() {
  const room = useRoomContext();
  const { setPanel } = useMeetingUi();
  const { canModerate } = useMyMeetingRole();
  const latest = useRef({ canModerate });

  useEffect(() => {
    latest.current = { canModerate };
  });

  useEffect(() => {
    const isSmall = () =>
      room.remoteParticipants.size + 1 <= MAX_PEOPLE_FOR_SOUNDS;
    const handleJoined = () => {
      if (isSmall()) playChime("join");
    };
    const handleLeft = () => {
      if (isSmall()) playChime("leave");
    };

    const handleMetadata = (
      previous: string | undefined,
      participant: Participant,
    ) => {
      if (!latest.current.canModerate || participant.isLocal) return;

      const { handRaisedAt, fullName } = parseParticipantMeta(
        participant.metadata,
        participant.name,
      );
      if (!handRaisedAt || parseParticipantMeta(previous).handRaisedAt) return;

      const toastId = `hand-${participant.identity}`;
      playChime("hand");
      toast.dismiss(toastId);
      toast.info(
        <div className="flex items-center gap-3">
          <span className="min-w-0 flex-1">{fullName} đã giơ tay</span>
          <Button
            type="link"
            size="small"
            onClick={() => {
              toast.dismiss(toastId);
              setPanel("people");
            }}
          >
            Mở danh sách
          </Button>
        </div>,
        { toastId, closeOnClick: false },
      );
    };

    room.on(RoomEvent.ParticipantConnected, handleJoined);
    room.on(RoomEvent.ParticipantDisconnected, handleLeft);
    room.on(RoomEvent.ParticipantMetadataChanged, handleMetadata);
    return () => {
      room.off(RoomEvent.ParticipantConnected, handleJoined);
      room.off(RoomEvent.ParticipantDisconnected, handleLeft);
      room.off(RoomEvent.ParticipantMetadataChanged, handleMetadata);
    };
  }, [room, setPanel]);
}
