import {
  createLocalAudioTrack,
  createLocalVideoTrack,
  VideoPresets,
} from "livekit-client";
import type { LocalAudioTrack, LocalVideoTrack } from "livekit-client";
import { useEffect, useState } from "react";

/**
 * Opens a device while it is enabled and closes it afterwards. The microphone
 * and the camera are separate, so one of them failing leaves the other alone.
 */
function usePreviewTrack<T extends LocalAudioTrack | LocalVideoTrack>(
  createTrack: (deviceId: string) => Promise<T>,
  enabled: boolean,
  deviceId: string,
) {
  const [track, setTrack] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let ignore = false;
    let opened: T | null = null;

    createTrack(deviceId)
      .then((newTrack) => {
        if (ignore) {
          newTrack.stop();
          return;
        }
        opened = newTrack;
        setTrack(newTrack);
      })
      .catch((reason: unknown) => {
        if (!ignore) {
          setError(reason instanceof Error ? reason : new Error("Unknown"));
        }
      });

    return () => {
      ignore = true;
      opened?.stop();
      setTrack(null);
      setError(null);
    };
  }, [createTrack, enabled, deviceId]);

  return { track, error };
}

const createMicTrack = (deviceId: string) =>
  createLocalAudioTrack({ deviceId });

const createCameraTrack = (deviceId: string) =>
  createLocalVideoTrack({
    deviceId,
    resolution: VideoPresets.h720.resolution,
  });

export const useMicPreview = (enabled: boolean, deviceId: string) =>
  usePreviewTrack(createMicTrack, enabled, deviceId);

export const useCameraPreview = (enabled: boolean, deviceId: string) =>
  usePreviewTrack(createCameraTrack, enabled, deviceId);
