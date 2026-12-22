import {
  usePagination,
  useVisualStableUpdate,
} from "@livekit/components-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo } from "react";

import { useElementSize } from "../hooks/useElementSize";
import { useMeetingUi } from "../MeetingUiContext";
import ParticipantTile from "../ParticipantTile";
import { getTileId } from "./tiles";
import type { Tile } from "./tiles";

const GAP = 12;
const RATIO = 16 / 9;

/** The biggest 16:9 tiles that fit. */
const fitTiles = (count: number, width: number, height: number) => {
  let best = { width: 0, height: 0 };
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    const maxWidth = (width - GAP * (columns - 1)) / columns;
    const maxHeight = (height - GAP * (rows - 1)) / rows;
    const tileWidth = Math.min(maxWidth, maxHeight * RATIO);
    if (tileWidth > best.width) {
      best = { width: tileWidth, height: tileWidth / RATIO };
    }
  }
  return { width: Math.floor(best.width), height: Math.floor(best.height) };
};

interface TileGridProps {
  tiles: Tile[];
  maxTiles: number;
}

/** Grid with pages. People who speak move to the first page. */
function TileGrid({ tiles, maxTiles }: TileGridProps) {
  const { pinnedId } = useMeetingUi();
  const { ref, width, height } = useElementSize<HTMLDivElement>();

  const stable = useVisualStableUpdate(tiles, maxTiles);
  const ordered = useMemo(() => {
    const pinned = stable.find((tile) => getTileId(tile) === pinnedId);
    return pinned
      ? [pinned, ...stable.filter((tile) => tile !== pinned)]
      : stable;
  }, [stable, pinnedId]);
  const page = usePagination(maxTiles, ordered);

  const isSingle = tiles.length === 1;
  const size = isSingle
    ? { width, height }
    : fitTiles(page.tracks.length, width, height);

  return (
    <div className="relative h-full w-full">
      <div
        ref={ref}
        className="flex h-full w-full flex-wrap content-center justify-center overflow-hidden"
        style={{ gap: GAP }}
      >
        {width > 0 &&
          page.tracks.map((tile) => (
            <div key={getTileId(tile)} style={size}>
              <ParticipantTile tile={tile} className="h-full w-full" />
            </div>
          ))}
      </div>

      {page.totalPageCount > 1 && (
        <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/70 px-2 py-1 text-sm text-white">
          <button
            type="button"
            aria-label="Trang trước"
            className="cursor-pointer disabled:cursor-default disabled:opacity-40"
            disabled={page.currentPage === 1}
            onClick={page.prevPage}
          >
            <ChevronLeft size={20} />
          </button>
          {page.currentPage}/{page.totalPageCount}
          <button
            type="button"
            aria-label="Trang sau"
            className="cursor-pointer disabled:cursor-default disabled:opacity-40"
            disabled={page.currentPage === page.totalPageCount}
            onClick={page.nextPage}
          >
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>
  );
}

export default TileGrid;
