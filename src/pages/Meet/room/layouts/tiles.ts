import type { TrackReferenceOrPlaceholder } from "@livekit/components-react";
import { Track } from "livekit-client";

export type Tile = TrackReferenceOrPlaceholder;

/** Stays the same while the person turns the camera on and off. */
export const getTileId = ({ participant, source }: Tile) =>
  `${participant.identity}:${source}`;

export const isScreenShare = ({ source }: Tile) =>
  source === Track.Source.ScreenShare;

export const hasVideo = ({ publication }: Tile) =>
  Boolean(publication && !publication.isMuted);
