import { CopyOutlined } from "@ant-design/icons";
import { Button } from "antd";
import dayjs from "dayjs";

import { copyJoinUrl } from "../../utils/copyJoinUrl";
import { buildJoinUrl } from "../../utils/meetingCode";
import { useMeetingRoomState } from "../hooks/useMeetingRoomState";
import { useMeetingUi } from "../MeetingUiContext";

function DetailsPanel() {
  const { code, meeting } = useMeetingUi();
  const { title } = useMeetingRoomState();

  return (
    <div className="flex flex-col gap-4 px-5 pb-5">
      <div>
        <div className="text-base font-medium break-words">{title}</div>
        {meeting.scheduledStartAt && meeting.scheduledEndAt && (
          <div className="mt-1 text-sm text-[#9aa0a6]">
            {dayjs(meeting.scheduledStartAt).format("HH:mm DD/MM/YYYY")} –{" "}
            {dayjs(meeting.scheduledEndAt).format("HH:mm DD/MM/YYYY")}
          </div>
        )}
        {meeting.description && (
          <p className="mt-2 mb-0 text-sm break-words whitespace-pre-wrap text-[#bdc1c6]">
            {meeting.description}
          </p>
        )}
      </div>
      <div>
        <div className="text-sm font-medium">Thông tin tham gia</div>
        <div className="mt-2 text-sm break-all">{buildJoinUrl(code)}</div>
        <div className="mt-1 text-sm text-[#9aa0a6]">Mã cuộc họp: {code}</div>
      </div>
      <Button
        type="link"
        className="self-start px-0"
        icon={<CopyOutlined />}
        onClick={() => copyJoinUrl(code)}
      >
        Sao chép thông tin tham gia
      </Button>
    </div>
  );
}

export default DetailsPanel;
