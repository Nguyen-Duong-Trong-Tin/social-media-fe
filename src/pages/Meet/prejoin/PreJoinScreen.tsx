import { Button } from "antd";
import { useNavigate } from "react-router-dom";

import type { IMeetingDetail } from "@/interfaces/meeting.interface";

import UserAvatar from "../components/UserAvatar";

interface PreJoinScreenProps {
  meeting: IMeetingDetail;
  joining: boolean;
  onJoin: () => void;
  onAsk: () => void;
}

const describePeople = ({
  liveParticipants,
  liveParticipantCount,
}: IMeetingDetail) => {
  if (!liveParticipantCount) return "Không có ai khác ở đây";

  const names = liveParticipants.slice(0, 2).map(({ fullName }) => fullName);
  const others = liveParticipantCount - names.length;
  if (others > 0) {
    return `${names.join(", ")} và ${others} người khác đang tham gia`;
  }
  return `${names.join(" và ")} đang tham gia`;
};

function PreJoinScreen({
  meeting,
  joining,
  onJoin,
  onAsk,
}: PreJoinScreenProps) {
  const navigate = useNavigate();

  if (meeting.joinMode === "DENIED") {
    return (
      <>
        <h1 className="m-0 text-2xl font-normal">
          Bạn không thể tham gia cuộc họp này
        </h1>
        <p className="m-0 text-[#5f6368]">
          Chỉ những người được mời mới vào được, hoặc yêu cầu của bạn đã bị từ
          chối nhiều lần.
        </p>
        <Button type="primary" size="large" onClick={() => navigate("/meet")}>
          Quay lại màn hình chính
        </Button>
      </>
    );
  }

  const waiting = meeting.joinMode === "WAIT_FOR_HOST";
  const asking = meeting.joinMode === "ASK";

  return (
    <>
      <h1 className="m-0 text-3xl font-normal">Bạn đã sẵn sàng tham gia?</h1>
      <div className="max-w-full text-lg break-words">{meeting.title}</div>

      <div className="flex flex-col items-center gap-2 text-sm text-[#5f6368]">
        {meeting.liveParticipants.length > 0 && (
          <div className="flex -space-x-2">
            {meeting.liveParticipants.map(({ userId, fullName, avatar }) => (
              <UserAvatar
                userId={userId}
                key={userId}
                name={fullName}
                avatar={avatar}
                className="ring-2 ring-white"
              />
            ))}
          </div>
        )}
        {describePeople(meeting)}
      </div>

      {meeting.recordingActive && (
        <div className="flex items-center gap-2 text-sm text-[#c5221f]">
          <span className="size-2 rounded-full bg-[#ea4335]" />
          Cuộc họp này đang được ghi lại
        </div>
      )}

      {meeting.alreadyInCall && (
        <p className="m-0 text-sm text-[#5f6368]">
          Bạn đang tham gia cuộc họp này trên một thiết bị khác
        </p>
      )}

      <Button
        type="primary"
        shape="round"
        size="large"
        className="px-8"
        disabled={waiting}
        loading={joining}
        onClick={asking ? onAsk : onJoin}
      >
        {asking
          ? "Yêu cầu tham gia"
          : meeting.alreadyInCall
            ? "Chuyển sang thiết bị này"
            : "Tham gia ngay"}
      </Button>

      {waiting && (
        <p role="status" className="m-0 text-sm text-[#5f6368]">
          Đang chờ người tổ chức bắt đầu cuộc họp…
        </p>
      )}
    </>
  );
}

export default PreJoinScreen;
