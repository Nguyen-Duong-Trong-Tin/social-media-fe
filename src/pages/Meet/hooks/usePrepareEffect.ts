import { useCallback } from "react";
import { toast } from "react-toastify";

import { createEffectProcessor } from "../utils/cameraEffects";
import { EFFECT_ERROR } from "./useCameraEffect";
import type { DeviceChoices } from "./useDeviceChoices";

/** Gets the chosen camera effect ready before entering. Null when that failed and the camera is off instead. */
export function usePrepareEffect({ effect, setCameraEnabled }: DeviceChoices) {
  return useCallback(
    () =>
      createEffectProcessor(effect).catch(() => {
        // Entering with the background in plain view is worse than without the camera
        toast.error(`${EFFECT_ERROR} nên máy ảnh đang tắt`);
        setCameraEnabled(false);
        return null;
      }),
    // setCameraEnabled only saves the choice
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [effect],
  );
}
