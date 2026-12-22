import { usePersistentUserChoices } from "@livekit/components-react";
import { useState } from "react";

const SPEAKER_KEY = "edumeet-speaker";

/** Not every browser lets a page choose the speaker. */
export const canChooseSpeaker =
  typeof HTMLMediaElement !== "undefined" &&
  "setSinkId" in HTMLMediaElement.prototype;

/** Microphone, camera and speaker of the user, remembered in this browser. */
export function useDeviceChoices() {
  const {
    userChoices,
    saveAudioInputEnabled,
    saveAudioInputDeviceId,
    saveVideoInputEnabled,
    saveVideoInputDeviceId,
  } = usePersistentUserChoices();
  const [speakerId, setSpeakerId] = useState(
    () => localStorage.getItem(SPEAKER_KEY) ?? "default",
  );
  // Meetings with "mute on entry" start muted without changing the saved choice
  const [mutedOnEntry, setMutedOnEntry] = useState(false);

  return {
    micEnabled: userChoices.audioEnabled && !mutedOnEntry,
    micId: userChoices.audioDeviceId,
    cameraEnabled: userChoices.videoEnabled,
    cameraId: userChoices.videoDeviceId,
    speakerId,
    setMicEnabled: (enabled: boolean) => {
      setMutedOnEntry(false);
      saveAudioInputEnabled(enabled);
    },
    setMicId: saveAudioInputDeviceId,
    setCameraEnabled: saveVideoInputEnabled,
    setCameraId: saveVideoInputDeviceId,
    setSpeakerId: (deviceId: string) => {
      localStorage.setItem(SPEAKER_KEY, deviceId);
      setSpeakerId(deviceId);
    },
    setMutedOnEntry,
  };
}

export type DeviceChoices = ReturnType<typeof useDeviceChoices>;
