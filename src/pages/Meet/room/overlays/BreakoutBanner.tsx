import { Button } from "antd";
import { useState } from "react";
import type { ReactNode } from "react";
import { toast } from "react-toastify";

import { askBreakoutHelp } from "@/services/meetingApi";

import { formatSeconds, getEndTime } from "../../utils/breakouts";
import { getMeetingErrorMessage } from "../../utils/meetingError";
import { useBreakouts } from "../contexts/BreakoutContext";
import { useCountdown } from "../hooks/useCountdown";
import { useMyMeetingRole } from "../hooks/useMyMeetingRole";
import { useMeetingUi } from "../MeetingUiContext";

/** Which breakout room I am in, or which one is waiting for me. */
function BreakoutBanner() {
  const { code, breakout } = useMeetingUi();
  const { isOrganizer } = useMyMeetingRole();
  const { mine, returnIn, isSwitching, enter } = useBreakouts();
  const secondsLeft = useCountdown(breakout && getEndTime(breakout));
  const [isAsking, setIsAsking] = useState(false);

  const askForHelp = async () => {
    setIsAsking(true);
    try {
      await askBreakoutHelp(code);
      toast.success("Đã báo cho người tổ chức", { toastId: "breakout-help" });
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không gửi được yêu cầu"));
    } finally {
      setIsAsking(false);
    }
  };

  if (!breakout) {
    if (!mine) return null;
    return (
      <Banner text={`Nhóm của bạn đang ở ${mine.name}`}>
        <Button
          type="primary"
          shape="round"
          loading={isSwitching}
          onClick={() => enter(mine)}
        >
          Tham gia {mine.name}
        </Button>
      </Banner>
    );
  }

  const text =
    returnIn !== null
      ? `Phòng nhóm nhỏ sắp đóng · quay lại sau ${returnIn} giây`
      : secondsLeft !== null
        ? `${breakout.name} · còn ${formatSeconds(secondsLeft)}`
        : breakout.name;

  return (
    <Banner text={text}>
      {!isOrganizer && returnIn === null && (
        <Button shape="round" loading={isAsking} onClick={askForHelp}>
          Yêu cầu trợ giúp
        </Button>
      )}
      <Button
        type="primary"
        shape="round"
        loading={isSwitching}
        onClick={() => enter(null)}
      >
        Quay lại phòng chính
      </Button>
    </Banner>
  );
}

function Banner({ text, children }: { text: string; children: ReactNode }) {
  return (
    <section
      aria-label="Phòng nhóm nhỏ"
      className="flex flex-wrap items-center justify-center gap-2 rounded-3xl bg-[#2d2e30] py-1.5 pr-1.5 pl-4 text-sm shadow-lg"
    >
      <span className="mr-1">{text}</span>
      {children}
    </section>
  );
}

export default BreakoutBanner;
