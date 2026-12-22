import { Button, Popconfirm } from "antd";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

import { formatSeconds, getEndTime } from "../../utils/breakouts";
import { getMeetingErrorMessage } from "../../utils/meetingError";
import { useBreakouts } from "../contexts/BreakoutContext";
import { useCountdown } from "../hooks/useCountdown";
import { useMeetingUi } from "../MeetingUiContext";
import BreakoutSetup from "./BreakoutSetup";

const REFRESH_MS = 10_000;

function BreakoutsPanel() {
  const { breakout } = useMeetingUi();
  const { rooms, isSwitching, enter, reload, closeAll } = useBreakouts();
  const [isClosing, setIsClosing] = useState(false);
  const secondsLeft = useCountdown(rooms.length ? getEndTime(rooms[0]) : null);

  // Another host may open them, and nothing tells when they are gone
  useEffect(() => {
    reload();
    const interval = window.setInterval(reload, REFRESH_MS);
    return () => window.clearInterval(interval);
  }, [reload]);

  if (!rooms.length) {
    return breakout ? null : <BreakoutSetup />;
  }

  const closing = rooms.some((room) => room.closing);

  const handleClose = async () => {
    setIsClosing(true);
    try {
      await closeAll();
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không đóng được các phòng"));
    } finally {
      setIsClosing(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 px-5 pb-5">
      <p role="status" className="m-0 text-sm text-[#9aa0a6]">
        {closing
          ? "Đang đóng, mọi người sắp quay lại phòng chính"
          : secondsLeft !== null
            ? `Tự đóng sau ${formatSeconds(secondsLeft)}`
            : "Các phòng mở đến khi bạn đóng"}
      </p>

      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {rooms.map((room) => (
          <li
            key={room.id}
            className="flex items-center gap-3 rounded-xl bg-[#3c4043] p-3"
          >
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">
                {room.name} ({room.members.length})
              </div>
              <div className="text-xs text-[#9aa0a6]">
                {room.members.map(({ fullName }) => fullName).join(", ") ||
                  "Chưa có ai"}
              </div>
            </div>
            {room.id === breakout?.id ? (
              <span className="text-xs">Bạn đang ở đây</span>
            ) : (
              <Button
                size="small"
                aria-label={`Tham gia ${room.name}`}
                disabled={closing || isSwitching}
                onClick={() => enter(room)}
              >
                Tham gia
              </Button>
            )}
          </li>
        ))}
      </ul>

      <Popconfirm
        title="Đóng tất cả các phòng?"
        description="Mọi người có 30 giây để quay lại phòng chính."
        okText="Đóng"
        cancelText="Huỷ"
        onConfirm={handleClose}
      >
        <Button danger disabled={closing} loading={isClosing}>
          Đóng tất cả các phòng
        </Button>
      </Popconfirm>
    </div>
  );
}

export default BreakoutsPanel;
