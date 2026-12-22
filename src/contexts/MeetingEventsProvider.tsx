import { PhoneFilled } from "@ant-design/icons";
import { Button, Modal } from "antd";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import { startRingtone } from "@/helpers/sound";
import { useMeetingEvent } from "@/hooks/useMeetingEvent";
import type { MeetingEvent } from "@/interfaces/realtime.interface";
import UserAvatar from "@/pages/Meet/components/UserAvatar";
import { declineRing } from "@/services/meetingApi";

import { useAuth } from "./AuthContext";

const RING_MS = 30000;
const TOAST_MS = 10000;

/** Shows calls, invitations and other meeting news on every page. */
export function MeetingEventsProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [ring, setRing] = useState<MeetingEvent<"RING"> | null>(null);

  useEffect(() => {
    if (!ring) return;

    const stopRingtone = startRingtone("incoming");
    const timeout = window.setTimeout(() => setRing(null), RING_MS);
    return () => {
      stopRingtone();
      window.clearTimeout(timeout);
    };
  }, [ring]);

  // Nobody is left to answer after logging out
  useEffect(() => {
    if (!currentUser) setRing(null);
  }, [currentUser]);

  const notify = (
    { type, meetingCode }: MeetingEvent,
    message: string,
    action: string,
    path: string,
  ) => {
    // The same id keeps repeated events from piling up
    const toastId = `${type}-${meetingCode}`;
    toast.dismiss(toastId);
    toast.info(
      <div className="flex items-center gap-3">
        <span className="min-w-0 flex-1 break-words">{message}</span>
        <Button
          type="link"
          size="small"
          onClick={() => {
            toast.dismiss(toastId);
            navigate(path);
          }}
        >
          {action}
        </Button>
      </div>,
      { toastId, autoClose: TOAST_MS, closeOnClick: false },
    );
  };

  useMeetingEvent(["RING", "RING_CANCELED"], (event) => {
    if (event.type === "RING") {
      // The ringing says it better
      toast.dismiss(`MEETING_STARTED-${event.meetingCode}`);
      setRing(event);
      return;
    }
    setRing((current) =>
      current?.meetingCode === event.meetingCode ? null : current,
    );
  });

  useMeetingEvent(
    [
      "MEETING_INVITED",
      "MEETING_STARTED",
      "MEETING_REMINDER",
      "RECORDING_READY",
      "NOTES_READY",
    ],
    (event) => {
      const path = `/meet/${event.meetingCode}`;
      const isOnMeetingPage = window.location.pathname === path;

      switch (event.type) {
        case "MEETING_INVITED": {
          const { invitedByName, title, scheduledStartAt } = event.data;
          const time = scheduledStartAt
            ? ` lúc ${dayjs(scheduledStartAt).format("HH:mm DD/MM")}`
            : "";
          notify(
            event,
            `${invitedByName} mời bạn tham gia '${title}'${time}`,
            "Xem",
            path,
          );
          break;
        }
        case "MEETING_STARTED": {
          if (isOnMeetingPage || ring?.meetingCode === event.meetingCode) break;
          const { title, groupName } = event.data;
          notify(
            event,
            `'${title}'${groupName ? ` (${groupName})` : ""} đã bắt đầu`,
            "Tham gia",
            path,
          );
          break;
        }
        case "MEETING_REMINDER": {
          if (isOnMeetingPage) break;
          const { title, scheduledStartAt } = event.data;
          notify(
            event,
            `'${title}' sẽ bắt đầu lúc ${dayjs(scheduledStartAt).format("HH:mm")}`,
            "Tham gia",
            path,
          );
          break;
        }
        case "RECORDING_READY":
          notify(
            event,
            `Bản ghi của '${event.data.title}' đã sẵn sàng`,
            "Xem",
            `/meet?recordings=${event.meetingCode}`,
          );
          break;
        case "NOTES_READY":
          notify(
            event,
            `Ghi chú AI của '${event.data.title}' đã sẵn sàng`,
            "Xem",
            `/meet?notes=${event.meetingCode}&session=${event.data.sessionId}`,
          );
          break;
      }
    },
  );

  const handleDecline = () => {
    if (!ring) return;
    setRing(null);
    // The call ends by itself when this fails
    declineRing(ring.meetingCode).catch(() => undefined);
  };

  const handleAnswer = () => {
    if (!ring) return;
    setRing(null);
    navigate(`/meet/${ring.meetingCode}?autojoin=1`);
  };

  return (
    <>
      {children}

      <Modal
        open={Boolean(ring)}
        centered
        closable={false}
        maskClosable={false}
        keyboard={false}
        footer={null}
        width={360}
        zIndex={2000}
      >
        {ring && (
          <div className="flex flex-col items-center gap-2 py-4 text-center">
            <UserAvatar
              userId={ring.data.callerId}
              name={ring.data.callerName}
              avatar={ring.data.callerAvatar}
              size={88}
              className="mb-2 animate-pulse"
            />
            <div className="text-lg font-medium">
              {ring.data.callerName} đang gọi bạn
            </div>
            <div className="text-[#5f6368]">{ring.data.title}</div>
            <div className="mt-5 flex gap-10">
              <RingButton
                label="Từ chối"
                color="#ea4335"
                iconClassName="rotate-[225deg]"
                onClick={handleDecline}
              />
              <RingButton
                label="Trả lời"
                color="#1a73e8"
                onClick={handleAnswer}
              />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

interface RingButtonProps {
  label: string;
  color: string;
  iconClassName?: string;
  onClick: () => void;
}

function RingButton({ label, color, iconClassName, onClick }: RingButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex cursor-pointer flex-col items-center gap-2 text-sm"
    >
      <span
        style={{ backgroundColor: color }}
        className="flex size-14 items-center justify-center rounded-full text-2xl text-white"
      >
        <PhoneFilled className={iconClassName} />
      </span>
      {label}
    </button>
  );
}
