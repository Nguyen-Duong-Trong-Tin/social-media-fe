import { usePersistentUserChoices } from "@livekit/components-react";
import { useState } from "react";

import { readSavedEffect, saveEffect } from "../utils/cameraEffects";
import type { CameraEffect } from "../utils/cameraEffects";

const SPEAKER_KEY = "edumeet-speaker";
const AUDIO_KEY = "edumeet-audio";

export interface AudioProcessing {
  noiseSuppression: boolean;
  echoCancellation: boolean;
}

const readAudio = (): AudioProcessing => {
  const defaults = { noiseSuppression: true, echoCancellation: true };
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(AUDIO_KEY) ?? "") };
  } catch {
    return defaults;
  }
};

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
  const [effect, setEffect] = useState(readSavedEffect);
  const [audio, setAudio] = useState(readAudio);
  // Meetings with "mute on entry" start muted without changing the saved choice
  const [mutedOnEntry, setMutedOnEntry] = useState(false);

  return {
    micEnabled: userChoices.audioEnabled && !mutedOnEntry,
    micId: userChoices.audioDeviceId,
    cameraEnabled: userChoices.videoEnabled,
    cameraId: userChoices.videoDeviceId,
    speakerId,
    /** Effect on the picture of the camera. */
    effect,
    /** Filters of the microphone. */
    audio,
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
    setEffect: (newEffect: CameraEffect) => {
      saveEffect(newEffect);
      setEffect(newEffect);
    },
    setAudio: (newAudio: AudioProcessing) => {
      localStorage.setItem(AUDIO_KEY, JSON.stringify(newAudio));
      setAudio(newAudio);
    },
    setMutedOnEntry,
  };
}

export type DeviceChoices = ReturnType<typeof useDeviceChoices>;
