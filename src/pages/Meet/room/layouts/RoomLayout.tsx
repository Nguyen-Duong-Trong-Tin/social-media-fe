import { useSpeakingParticipants, useTracks } from "@livekit/components-react";
import { Track } from "livekit-client";
import { useEffect, useMemo, useState } from "react";

import { useIsMobile } from "@/hooks/useIsMobile";

import { useMeetingUi } from "../MeetingUiContext";
import ParticipantTile from "../ParticipantTile";
import TileGrid from "./TileGrid";
import { getTileId, hasVideo, isScreenShare } from "./tiles";
import type { Tile } from "./tiles";

const AUTO_MAX_TILES = 16;
const MOBILE_MAX_TILES = 4;
/** Tiles next to the main one. */
const STRIP_TILES = 6;
const MOBILE_STRIP_TILES = 3;

/** The last other person who spoke, so the main tile does not jump back in a pause. */
const useLastSpeaker = () => {
  const speakers = useSpeakingParticipants();
  const [identity, setIdentity] = useState<string>();
  const current = speakers.find((speaker) => !speaker.isLocal)?.identity;

  useEffect(() => {
    if (current) setIdentity(current);
  }, [current]);

  return current ?? identity;
};

const pickMainTile = (
  tiles: Tile[],
  pinnedId: string | null,
  speaker: string | undefined,
) =>
  tiles.find((tile) => getTileId(tile) === pinnedId) ??
  tiles.find((tile) => isScreenShare(tile) && !tile.participant.isLocal) ??
  tiles.find(isScreenShare) ??
  tiles.find((tile) => tile.participant.identity === speaker) ??
  tiles.find((tile) => !tile.participant.isLocal) ??
  tiles[0];

function RoomLayout() {
  const isMobile = useIsMobile();
  const { layout, pinnedId } = useMeetingUi();
  const speaker = useLastSpeaker();
  const allTiles = useTracks(
    [
      { source: Track.Source.Camera, withPlaceholder: true },
      { source: Track.Source.ScreenShare, withPlaceholder: false },
    ],
    { onlySubscribed: false },
  );

  const tiles = useMemo(() => {
    const visible = allTiles.filter((tile) => {
      if (isScreenShare(tile) || getTileId(tile) === pinnedId) return true;
      if (!layout.showSelf && tile.participant.isLocal) return false;
      return !layout.hideWithoutVideo || hasVideo(tile);
    });
    // An empty room is worse than a hidden tile
    return visible.length ? visible : allTiles;
  }, [allTiles, layout.showSelf, layout.hideWithoutVideo, pinnedId]);

  const mainTile = pickMainTile(tiles, pinnedId, speaker);
  if (!mainTile) return null;

  if (layout.mode === "SPOTLIGHT") {
    return <ParticipantTile tile={mainTile} className="h-full w-full" />;
  }

  const isPinned = getTileId(mainTile) === pinnedId;
  const hasMain =
    layout.mode === "SIDEBAR" ||
    (layout.mode === "AUTO" && (isPinned || isScreenShare(mainTile)));

  if (hasMain && tiles.length > 1) {
    return (
      <div
        className={`grid h-full w-full gap-3 ${
          isMobile
            ? "grid-rows-[minmax(0,1fr)_7rem]"
            : "grid-cols-[minmax(0,1fr)_minmax(180px,18%)]"
        }`}
      >
        <ParticipantTile tile={mainTile} className="h-full w-full" />
        <TileGrid
          tiles={tiles.filter((tile) => tile !== mainTile)}
          maxTiles={isMobile ? MOBILE_STRIP_TILES : STRIP_TILES}
        />
      </div>
    );
  }

  const maxTiles =
    layout.mode === "TILED" ? layout.maxTiles : AUTO_MAX_TILES;
  return (
    <TileGrid
      tiles={tiles}
      maxTiles={isMobile ? MOBILE_MAX_TILES : maxTiles}
    />
  );
}

export default RoomLayout;
