import {
  useConnectionState,
  useParticipants,
  useRoomContext,
} from "@livekit/components-react";
import { CloseOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { ConnectionState } from "livekit-client";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import { startRingtone } from "@/helpers/sound";
import { useMeetingEvent } from "@/hooks/useMeetingEvent";
import type { ICallee } from "@/interfaces/meeting.interface";
import { cancelRing, ringUsers } from "@/services/meetingApi";

import UserAvatar from "../../components/UserAvatar";
import { getMeetingErrorMessage } from "../../utils/meetingError";
import { useMeetingUi } from "../MeetingUiContext";

/** As long as the backend lets it ring. */
const RING_MS = 45_000;

/** Calls people when the room opens, and shows it until one of them comes. */
function OutgoingCall({ callees }: { callees: ICallee[] }) {
  const room = useRoomContext();
  const isConnected = useConnectionState() === ConnectionState.Connected;
  const participants = useParticipants();
  const { code } = useMeetingUi();
  /** 0 until the room is connected for the first time. */
  const [attempt, setAttempt] = useState(0);
  const [isOver, setIsOver] = useState(false);
  const [declinedIds, setDeclinedIds] = useState<number[]>([]);
  const [isClosed, setIsClosed] = useState(!callees.length);
  const isRinging = useRef(false);

  const isAnswered = callees.some(({ id }) =>
    participants.some(({ identity }) => identity === `user-${id}`),
  );
  const isDeclined = callees.every(({ id }) => declinedIds.includes(id));
  const isCalling = !isClosed && !isOver && !isDeclined;

  useEffect(() => {
    if (isConnected) setAttempt((old) => old || 1);
  }, [isConnected]);

  // Stays closed when the one who answered leaves again
  useEffect(() => {
    if (isAnswered) setIsClosed(true);
  }, [isAnswered]);

  useEffect(() => {
    if (!attempt || !callees.length) return;

    let ignore = false;
    let timeout: number | undefined;
    const end = () => {
      isRinging.current = false;
      setIsOver(true);
    };
    const call = async () => {
      isRinging.current = true;
      try {
        await ringUsers(
          code,
          callees.map(({ id }) => id),
        );
        if (!ignore) timeout = window.setTimeout(end, RING_MS);
      } catch (error) {
        if (ignore) return;
        toast.error(getMeetingErrorMessage(error, "Không gọi được"));
        end();
      }
    };
    call();
    return () => {
      ignore = true;
      window.clearTimeout(timeout);
      // The caller has left: nobody should answer to an empty room
      if (isRinging.current) cancelRing(code).catch(() => undefined);
      isRinging.current = false;
    };
  }, [attempt, callees, code]);

  useEffect(() => {
    if (isCalling && attempt) return startRingtone("outgoing");
  }, [isCalling, attempt]);

  useMeetingEvent("RING_DECLINED", (event) => {
    if (event.meetingCode !== code) return;
    const { userId, fullName } = event.data;
    toast.info(`${fullName} đã từ chối cuộc gọi`, {
      toastId: `ring-declined-${userId}`,
    });
    setDeclinedIds((old) => [...old, userId]);
  });

  if (isClosed) return null;

  const handleCancel = () => {
    isRinging.current = false;
    setIsClosed(true);
    // The ringing ends by itself when this fails
    cancelRing(code).catch(() => undefined);
  };

  const handleAgain = () => {
    isRinging.current = false;
    setDeclinedIds([]);
    setIsOver(false);
    setAttempt((old) => old + 1);
  };

  return (
    <div
      role="dialog"
      aria-label="Cuộc gọi đi"
      className="absolute top-1/2 left-1/2 z-30 flex w-80 max-w-[calc(100%-2rem)] -translate-1/2 flex-col items-center gap-4 rounded-2xl bg-[#2d2e30] p-6 text-center shadow-2xl"
    >
      {!isCalling && (
        <Button
          type="text"
          shape="circle"
          className="absolute! top-2 right-2"
          icon={<CloseOutlined />}
          aria-label="Đóng"
          onClick={() => setIsClosed(true)}
        />
      )}
      <ul className="m-0 flex max-h-60 list-none flex-wrap justify-center gap-4 overflow-y-auto p-0">
        {callees.map(({ id, fullName, avatar }) => (
          <li key={id} className="flex w-20 flex-col items-center gap-1.5">
            <UserAvatar
              userId={id}
              name={fullName}
              avatar={avatar}
              size={56}
              className={isCalling ? "animate-pulse" : ""}
            />
            <span className="w-full truncate text-xs">{fullName}</span>
          </li>
        ))}
      </ul>
      <div role="status" className="text-lg">
        {isCalling
          ? "Đang gọi…"
          : isDeclined
            ? "Cuộc gọi bị từ chối"
            : "Không có ai trả lời"}
      </div>
      {isCalling ? (
        <Button danger type="primary" shape="round" onClick={handleCancel}>
          Huỷ
        </Button>
      ) : (
        <div className="flex gap-3">
          <Button type="primary" shape="round" onClick={handleAgain}>
            Gọi lại
          </Button>
          <Button shape="round" onClick={() => room.disconnect()}>
            Rời
          </Button>
        </div>
      )}
    </div>
  );
}

export default OutgoingCall;
