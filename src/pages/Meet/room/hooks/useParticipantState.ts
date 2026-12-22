import { ParticipantEvent } from "livekit-client";
import type { Participant } from "livekit-client";
import { useCallback, useSyncExternalStore } from "react";

type EventName = Parameters<Participant["on"]>[0];

const TRACK_EVENTS: EventName[] = [
  ParticipantEvent.TrackPublished,
  ParticipantEvent.TrackUnpublished,
  ParticipantEvent.LocalTrackPublished,
  ParticipantEvent.LocalTrackUnpublished,
  ParticipantEvent.TrackMuted,
  ParticipantEvent.TrackUnmuted,
];
const SPEAKING_EVENTS: EventName[] = [ParticipantEvent.IsSpeakingChanged];
const QUALITY_EVENTS: EventName[] = [ParticipantEvent.ConnectionQualityChanged];
const METADATA_EVENTS: EventName[] = [ParticipantEvent.ParticipantMetadataChanged];

/** Reads one plain value of a participant again after each of the events. */
function useParticipantState<T extends string | number | boolean | undefined>(
  participant: Participant,
  events: EventName[],
  read: (participant: Participant) => T,
) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      events.forEach((event) => participant.on(event, onChange));
      return () => {
        events.forEach((event) => participant.off(event, onChange));
      };
    },
    [participant, events],
  );
  return useSyncExternalStore(subscribe, () => read(participant));
}

export const useIsMicOn = (participant: Participant) =>
  useParticipantState(participant, TRACK_EVENTS, (p) => p.isMicrophoneEnabled);

export const useIsCameraOn = (participant: Participant) =>
  useParticipantState(participant, TRACK_EVENTS, (p) => p.isCameraEnabled);

export const useIsPresenting = (participant: Participant) =>
  useParticipantState(participant, TRACK_EVENTS, (p) => p.isScreenShareEnabled);

export const useIsTalking = (participant: Participant) =>
  useParticipantState(participant, SPEAKING_EVENTS, (p) => p.isSpeaking);

export const useQuality = (participant: Participant) =>
  useParticipantState(participant, QUALITY_EVENTS, (p) => p.connectionQuality);

export const useMetadataText = (participant: Participant) =>
  useParticipantState(participant, METADATA_EVENTS, (p) => p.metadata);
