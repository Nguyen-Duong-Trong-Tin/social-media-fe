import { isTrackReference, VideoTrack } from "@livekit/components-react";
import { Tooltip } from "antd";
import { ConnectionQuality } from "livekit-client";
import { MicOff, Pin, PinOff, ScreenShare, WifiLow } from "lucide-react";

import UserAvatar from "../components/UserAvatar";
import GuestTag from "./GuestTag";
import { useRaisedHands } from "./contexts/RaisedHandsContext";
import { useReactions } from "./contexts/ReactionsContext";
import { useParticipantMeta } from "./hooks/useParticipantMeta";
import {
  useIsCameraOn,
  useIsMicOn,
  useIsTalking,
  useQuality,
} from "./hooks/useParticipantState";
import { getTileId, isScreenShare } from "./layouts/tiles";
import type { Tile } from "./layouts/tiles";
import { useMeetingUi } from "./MeetingUiContext";
import SoundWave from "./SoundWave";

interface ParticipantTileProps {
  tile: Tile;
  className?: string;
}

function ParticipantTile({ tile, className = "" }: ParticipantTileProps) {
  const { participant } = tile;
  const { pinnedId, togglePin } = useMeetingUi();
  const meta = useParticipantMeta(participant);
  const micOn = useIsMicOn(participant);
  const cameraOn = useIsCameraOn(participant);
  const talking = useIsTalking(participant) && micOn;
  const quality = useQuality(participant);

  const handRank = useRaisedHands().indexOf(participant.identity) + 1;
  const reaction = useReactions()
    .reactions.filter(({ identity }) => identity === participant.identity)
    .at(-1);

  const isScreen = isScreenShare(tile);
  const showVideo = isTrackReference(tile) && (isScreen || cameraOn);
  const isPinned = pinnedId === getTileId(tile);
  const isWeak =
    quality === ConnectionQuality.Poor || quality === ConnectionQuality.Lost;

  const name = participant.isLocal ? "Bạn" : meta.fullName;
  const label = isScreen
    ? participant.isLocal
      ? "Màn hình của bạn"
      : `Màn hình của ${name}`
    : meta.role === "HOST"
      ? `${name} (Người tổ chức)`
      : name;

  return (
    <div
      data-tile={getTileId(tile)}
      data-talking={talking && !isScreen}
      className={`group @container relative overflow-hidden rounded-xl bg-[#3c4043] text-[#e8eaed] ${className}`}
    >
      {showVideo ? (
        <VideoTrack
          trackRef={tile}
          className={`h-full w-full ${isScreen ? "bg-black object-contain" : "object-cover"} ${
            participant.isLocal && !isScreen ? "-scale-x-100" : ""
          }`}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex aspect-square h-[45%] max-h-32 items-center justify-center">
            <UserAvatar
              userId={meta.userId}
              name={meta.fullName}
              avatar={meta.avatar}
              size="100%"
            />
          </div>
        </div>
      )}

      {/* Drawn over the video, which would hide a border of the tile itself */}
      {talking && !isScreen && (
        <div className="pointer-events-none absolute inset-0 rounded-xl border-3 border-[#8ab4f8]" />
      )}

      {!isScreen && (
        <div className="absolute top-2 right-2 flex size-7 items-center justify-center rounded-full bg-black/45">
          {micOn ? (
            <SoundWave active={talking} />
          ) : (
            <MicOff size={15} aria-label="Micrô đang tắt" />
          )}
        </div>
      )}

      <div className="absolute top-2 left-2 flex gap-1.5">
        {handRank > 0 && !isScreen && (
          <span
            role="img"
            aria-label={`Giơ tay thứ ${handRank}`}
            className="flex h-7 items-center gap-1 rounded-full bg-[#e8eaed] px-2 text-sm font-medium text-[#202124]"
          >
            ✋ {handRank}
          </span>
        )}
        {isWeak && !isScreen && (
          <Tooltip title="Kết nối mạng yếu">
            <span className="flex size-7 items-center justify-center rounded-full bg-black/45 text-[#fdd663]">
              <WifiLow size={16} />
            </span>
          </Tooltip>
        )}
      </div>

      {reaction && !isScreen && (
        <span
          key={reaction.id}
          className="absolute right-3 bottom-2 animate-bounce text-3xl"
        >
          {reaction.emoji}
        </span>
      )}

      <div className="absolute bottom-2 left-3 flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 text-sm font-medium [text-shadow:0_1px_2px_rgba(0,0,0,.7)]">
        {isScreen && <ScreenShare size={16} className="shrink-0" />}
        {isPinned && <Pin size={14} className="shrink-0" />}
        <span className="truncate">{label}</span>
        {meta.guest && <GuestTag />}
      </div>

      <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <Tooltip title={isPinned ? "Bỏ ghim" : "Ghim"}>
          <button
            type="button"
            aria-label={`${isPinned ? "Bỏ ghim" : "Ghim"} ${label}`}
            aria-pressed={isPinned}
            onClick={() => togglePin(getTileId(tile))}
            className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-black/60 hover:bg-black/80"
          >
            {isPinned ? <PinOff size={20} /> : <Pin size={20} />}
          </button>
        </Tooltip>
      </div>
    </div>
  );
}

export default ParticipantTile;
