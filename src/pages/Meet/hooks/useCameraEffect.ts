import type { LocalVideoTrack } from "livekit-client";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import { applyEffect, supportsCameraEffects } from "../utils/cameraEffects";
import type { CameraEffect } from "../utils/cameraEffects";

export const EFFECT_ERROR = "Không áp dụng được hiệu ứng nền";
export const EFFECTS_UNSUPPORTED = "Trình duyệt này không hỗ trợ hiệu ứng nền";

/** Null while it is not known yet. */
export function useEffectsSupport() {
  const [isSupported, setIsSupported] = useState<boolean | null>(null);

  useEffect(() => {
    let ignore = false;
    supportsCameraEffects()
      .catch(() => false)
      .then((result) => {
        if (!ignore) setIsSupported(result);
      });
    return () => {
      ignore = true;
    };
  }, []);

  return isSupported;
}

/** Keeps the effect on the camera. Returns whether a change is still going on. */
export function useCameraEffect(
  track: LocalVideoTrack | null,
  effect: CameraEffect,
) {
  const [isApplying, setIsApplying] = useState(false);
  // One change at a time, in order
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    if (!track) return;

    let isStale = false;
    queue.current = queue.current.then(async () => {
      if (isStale) return;
      setIsApplying(true);
      try {
        await applyEffect(track, effect);
      } catch (error) {
        // Closing the camera meanwhile fails too, but nobody is waiting for it
        if (!isStale) {
          console.error("Could not apply the camera effect", error);
          toast.error(EFFECT_ERROR, { toastId: "camera-effect" });
        }
      }
      setIsApplying(false);
    });
    return () => {
      isStale = true;
    };
  }, [track, effect]);

  return isApplying;
}
