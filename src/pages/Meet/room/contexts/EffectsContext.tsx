import { useRoomContext } from "@livekit/components-react";
import { LocalVideoTrack, ParticipantEvent, Track } from "livekit-client";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { useCameraEffect } from "../../hooks/useCameraEffect";
import { createEffectProcessor } from "../../utils/cameraEffects";
import { useMeetingUi } from "../MeetingUiContext";

interface EffectsValue {
  /** Null while my camera is off. */
  track: LocalVideoTrack | null;
  isApplying: boolean;
}

const EffectsContext = createContext<EffectsValue | undefined>(undefined);

/** Track of my camera while it is on. */
const useMyCameraTrack = () => {
  const { localParticipant } = useRoomContext();
  const [track, setTrack] = useState<LocalVideoTrack | null>(null);

  useEffect(() => {
    const update = () => {
      const publication = localParticipant.getTrackPublication(
        Track.Source.Camera,
      );
      const current = publication?.track;
      setTrack(
        current instanceof LocalVideoTrack && !publication?.isMuted
          ? current
          : null,
      );
    };
    const events = [
      ParticipantEvent.LocalTrackPublished,
      ParticipantEvent.LocalTrackUnpublished,
      ParticipantEvent.TrackMuted,
      ParticipantEvent.TrackUnmuted,
    ] as const;

    update();
    events.forEach((event) => localParticipant.on(event, update));
    return () => {
      events.forEach((event) => localParticipant.off(event, update));
    };
  }, [localParticipant]);

  return track;
};

/** Applies the chosen effect to my camera, now and each time it starts. */
export function EffectsProvider({ children }: { children: ReactNode }) {
  const room = useRoomContext();
  const { choices } = useMeetingUi();
  const { effect } = choices;
  const track = useMyCameraTrack();
  const isApplying = useCameraEffect(track, effect);
  const appliedEffect = useRef(effect);

  // A camera started later must have the effect from its first picture on
  useEffect(() => {
    if (appliedEffect.current === effect) return;
    appliedEffect.current = effect;

    let ignore = false;
    createEffectProcessor(effect)
      // useCameraEffect reports it when the camera is on
      .catch(() => undefined)
      .then((processor) => {
        if (ignore) return;
        room.options.videoCaptureDefaults = {
          ...room.options.videoCaptureDefaults,
          processor,
        };
        // A camera that is off would come back with the old effect, so start a new one instead
        const publication = room.localParticipant.getTrackPublication(
          Track.Source.Camera,
        );
        if (publication?.isMuted && publication.track) {
          room.localParticipant.unpublishTrack(publication.track);
        }
      });
    return () => {
      ignore = true;
    };
  }, [room, effect]);

  const value = useMemo(() => ({ track, isApplying }), [track, isApplying]);

  return (
    <EffectsContext.Provider value={value}>{children}</EffectsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useEffects = () => {
  const context = useContext(EffectsContext);
  if (!context) {
    throw new Error("useEffects must be used within EffectsProvider");
  }
  return context;
};
