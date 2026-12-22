import { useRoomContext } from "@livekit/components-react";
import { LocalAudioTrack, Track } from "livekit-client";

import type { AudioProcessing } from "../../hooks/useDeviceChoices";
import { getAudioCaptureOptions } from "../../utils/audioCapture";
import { useMeetingUi } from "../MeetingUiContext";

/** Changes the noise and echo filters of my microphone during the call. */
export function useAudioProcessing() {
  const room = useRoomContext();
  const { choices } = useMeetingUi();

  const change = async (changes: Partial<AudioProcessing>) => {
    const audio = { ...choices.audio, ...changes };
    choices.setAudio(audio);
    room.options.audioCaptureDefaults = {
      ...room.options.audioCaptureDefaults,
      ...getAudioCaptureOptions(audio),
    };

    // The browser reads these only when it opens the microphone
    const track = room.localParticipant.getTrackPublication(
      Track.Source.Microphone,
    )?.track;
    if (track instanceof LocalAudioTrack) {
      await track.restartTrack({
        ...room.options.audioCaptureDefaults,
        deviceId: room.getActiveDevice("audioinput"),
      });
    }
  };

  return { audio: choices.audio, change };
}
