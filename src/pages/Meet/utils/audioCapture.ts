import type { AudioCaptureOptions } from "livekit-client";

import type { AudioProcessing } from "../hooks/useDeviceChoices";

export const getAudioCaptureOptions = ({
  noiseSuppression,
  echoCancellation,
}: AudioProcessing): AudioCaptureOptions => ({
  noiseSuppression,
  echoCancellation,
  // A stronger noise filter that LiveKit turns on by default
  voiceIsolation: noiseSuppression,
});
