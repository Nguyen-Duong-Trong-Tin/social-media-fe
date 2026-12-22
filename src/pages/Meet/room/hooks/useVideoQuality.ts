import {
  LocalVideoTrack,
  RoomEvent,
  Track,
  VideoPresets,
  VideoQuality,
} from "livekit-client";
import type { RemoteTrackPublication, Room } from "livekit-client";
import { useEffect, useState } from "react";
import { useRoomContext } from "@livekit/components-react";

const SEND_KEY = "edumeet-send-quality";
const RECEIVE_KEY = "edumeet-receive-quality";

export type QualityChoice = "AUTO" | "HD" | "SD";

const readChoice = (key: string): QualityChoice => {
  const saved = localStorage.getItem(key);
  return saved === "HD" || saved === "SD" ? saved : "AUTO";
};

/** Size of the camera picture for the saved choice. */
export const getSendResolution = (choice = readChoice(SEND_KEY)) =>
  (choice === "SD" ? VideoPresets.h360 : VideoPresets.h720).resolution;

const limitReceived = (room: Room, choice: QualityChoice) => {
  // The highest layer sent is 720p, so only SD is a real limit
  const quality = choice === "SD" ? VideoQuality.MEDIUM : VideoQuality.HIGH;
  room.remoteParticipants.forEach((participant) =>
    participant.videoTrackPublications.forEach((publication) => {
      if (publication.source === Track.Source.Camera) {
        publication.setVideoQuality(quality);
      }
    }),
  );
};

/** Quality of the video that is sent and received. */
export function useVideoQuality() {
  const room = useRoomContext();
  const [send, setSend] = useState(() => readChoice(SEND_KEY));
  const [receive, setReceive] = useState(() => readChoice(RECEIVE_KEY));

  const changeSend = async (choice: QualityChoice) => {
    localStorage.setItem(SEND_KEY, choice);
    setSend(choice);
    room.options.videoCaptureDefaults = {
      ...room.options.videoCaptureDefaults,
      resolution: getSendResolution(choice),
    };

    const track = room.localParticipant.getTrackPublication(
      Track.Source.Camera,
    )?.track;
    if (track instanceof LocalVideoTrack && !track.isMuted) {
      await track.restartTrack({
        deviceId: room.getActiveDevice("videoinput"),
        resolution: getSendResolution(choice),
      });
    }
  };

  const changeReceive = (choice: QualityChoice) => {
    localStorage.setItem(RECEIVE_KEY, choice);
    setReceive(choice);
    limitReceived(room, choice);
  };

  return { send, receive, changeSend, changeReceive };
}

/** Keeps the saved limit for the people who come later. */
export function useReceiveQualityLimit() {
  const room = useRoomContext();

  useEffect(() => {
    const handleSubscribed = (
      _track: unknown,
      publication: RemoteTrackPublication,
    ) => {
      if (
        publication.source === Track.Source.Camera &&
        readChoice(RECEIVE_KEY) === "SD"
      ) {
        publication.setVideoQuality(VideoQuality.MEDIUM);
      }
    };
    room.on(RoomEvent.TrackSubscribed, handleSubscribed);
    return () => {
      room.off(RoomEvent.TrackSubscribed, handleSubscribed);
    };
  }, [room]);
}
