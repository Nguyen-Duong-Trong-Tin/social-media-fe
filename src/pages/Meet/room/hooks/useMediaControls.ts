import { useRoomContext } from "@livekit/components-react";
import { ParticipantEvent, Track } from "livekit-client";
import type { TrackPublication } from "livekit-client";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import { EFFECT_ERROR } from "../../hooks/useCameraEffect";
import { getDeviceErrorMessage } from "../../utils/deviceError";
import type { MeetingSettings } from "../../utils/roomMetadata";
import { useMeetingUi } from "../MeetingUiContext";
import { useMeetingRoomState } from "./useMeetingRoomState";
import { useMyMeetingRole } from "./useMyMeetingRole";
import {
  useIsCameraOn,
  useIsMicOn,
  useIsPresenting,
} from "./useParticipantState";

export const canPresent = Boolean(navigator.mediaDevices?.getDisplayMedia);

const toError = (error: unknown) =>
  error instanceof Error ? error : new Error(String(error));

/** Turns my microphone, camera and screen sharing on and off. Used once in the room. */
export function useMediaControls() {
  const { localParticipant } = useRoomContext();
  const { choices } = useMeetingUi();
  const { settings } = useMeetingRoomState();
  const { isOrganizer } = useMyMeetingRole();
  const micOn = useIsMicOn(localParticipant);
  const cameraOn = useIsCameraOn(localParticipant);
  const presenting = useIsPresenting(localParticipant);
  // Opening a device takes a while, and a second click meanwhile would undo the first
  const [busy, setBusy] = useState(false);
  /** Tells my own muting from the host's. */
  const isTogglingMic = useRef(false);

  const micLocked = !settings.allowMicrophone && !isOrganizer;
  const cameraLocked = !settings.allowCamera && !isOrganizer;
  const presentLocked = !settings.allowScreenShare && !isOrganizer;

  const run = async (action: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  const toggleMic = () =>
    run(async () => {
      if (micLocked && !micOn) return;
      isTogglingMic.current = true;
      try {
        await localParticipant.setMicrophoneEnabled(!micOn);
        choices.setMicEnabled(!micOn);
      } catch (error) {
        toast.error(getDeviceErrorMessage(toError(error), "micrô"));
      } finally {
        isTogglingMic.current = false;
      }
    });

  const toggleCamera = () =>
    run(async () => {
      if (cameraLocked && !cameraOn) return;
      try {
        await localParticipant.setCameraEnabled(!cameraOn);
        choices.setCameraEnabled(!cameraOn);
      } catch (error) {
        // The browser's own errors are about the camera, the others about the effect
        const isEffectError =
          choices.effect.options && !(error instanceof DOMException);
        toast.error(
          isEffectError
            ? `${EFFECT_ERROR}, hãy chọn “Không dùng hiệu ứng” rồi bật lại`
            : getDeviceErrorMessage(toError(error), "máy ảnh"),
        );
      }
    });

  const togglePresenting = () =>
    run(async () => {
      if (presentLocked && !presenting) return;
      try {
        await localParticipant.setScreenShareEnabled(!presenting, {
          audio: true,
          selfBrowserSurface: "exclude",
        });
      } catch (error) {
        // Closing the browser's own dialog is not a failure
        if (toError(error).name !== "NotAllowedError") {
          toast.error("Không trình bày được màn hình");
        }
      }
    });

  return {
    micOn,
    micLocked,
    toggleMic,
    isTogglingMic,
    cameraOn,
    cameraLocked,
    toggleCamera,
    presenting,
    presentLocked,
    togglePresenting,
  };
}

export type MediaControls = ReturnType<typeof useMediaControls>;

const LOCK_MESSAGES: Partial<Record<keyof MeetingSettings, string>> = {
  allowMicrophone: "Người tổ chức đã tắt micrô của mọi người",
  allowCamera: "Người tổ chức đã tắt máy ảnh của mọi người",
  allowScreenShare: "Người tổ chức đã tắt tính năng chia sẻ màn hình",
};

const FORCED_MUTE_DELAY_MS = 600;

/** Tells me when a host turns something off for me. Used once in the room. */
export function useHostActionToasts(controls: MediaControls) {
  const { localParticipant } = useRoomContext();
  const { settings } = useMeetingRoomState();
  const { isOrganizer } = useMyMeetingRole();
  const previous = useRef(settings);
  const { micLocked, isTogglingMic } = controls;
  const latest = useRef({ micLocked });

  useEffect(() => {
    latest.current = { micLocked };
  });

  useEffect(() => {
    const old = previous.current;
    previous.current = settings;
    if (isOrganizer) return;

    (Object.keys(LOCK_MESSAGES) as (keyof MeetingSettings)[]).forEach((key) => {
      if (old[key] && !settings[key]) {
        toast.info(LOCK_MESSAGES[key], { toastId: key });
      }
    });
  }, [settings, isOrganizer]);

  useEffect(() => {
    let timeout: number | undefined;
    const handleMuted = (publication: TrackPublication) => {
      if (publication.source !== Track.Source.Microphone) return;
      if (isTogglingMic.current) return;

      // The room settings arrive separately, and locking everyone has its own message
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => {
        if (!latest.current.micLocked) {
          toast.info("Người tổ chức đã tắt tiếng của bạn");
        }
      }, FORCED_MUTE_DELAY_MS);
    };
    localParticipant.on(ParticipantEvent.TrackMuted, handleMuted);
    return () => {
      window.clearTimeout(timeout);
      localParticipant.off(ParticipantEvent.TrackMuted, handleMuted);
    };
  }, [localParticipant, isTogglingMic]);
}
