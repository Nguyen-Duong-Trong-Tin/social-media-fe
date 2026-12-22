import { CloseOutlined, CopyOutlined, UserAddOutlined } from "@ant-design/icons";
import { Button } from "antd";

import { copyJoinUrl } from "../../utils/copyJoinUrl";
import { buildJoinUrl } from "../../utils/meetingCode";

interface MeetingReadyCardProps {
  code: string;
  onAddPeople: () => void;
  onClose: () => void;
}

/** Shown to the host of an instant meeting. It does not cover the room. */
function MeetingReadyCard({
  code,
  onAddPeople,
  onClose,
}: MeetingReadyCardProps) {
  return (
    <div
      role="dialog"
      aria-label="Cuộc họp của bạn đã sẵn sàng"
      className="fixed bottom-24 left-4 z-30 flex w-[calc(100vw-2rem)] max-w-90 flex-col gap-4 rounded-xl bg-white p-5 text-[#202124] shadow-2xl"
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="m-0 text-lg font-medium">
          Cuộc họp của bạn đã sẵn sàng
        </h2>
        <Button
          type="text"
          shape="circle"
          icon={<CloseOutlined />}
          aria-label="Đóng"
          onClick={onClose}
        />
      </div>
      <Button
        type="primary"
        shape="round"
        className="self-start"
        icon={<UserAddOutlined />}
        onClick={onAddPeople}
      >
        Thêm người khác
      </Button>
      <p className="m-0 text-sm text-[#5f6368]">
        Hoặc chia sẻ đường liên kết này với người bạn muốn mời họp
      </p>
      <div className="flex items-center justify-between gap-2 rounded bg-[#f1f3f4] py-1 pr-1 pl-3 text-sm">
        <span className="truncate">{buildJoinUrl(code)}</span>
        <Button
          type="text"
          icon={<CopyOutlined />}
          aria-label="Sao chép đường liên kết"
          onClick={() => copyJoinUrl(code)}
        />
      </div>
      <p className="m-0 text-xs text-[#5f6368]">
        Người dùng link này cần được bạn cho phép khi không thuộc danh sách tin
        cậy
      </p>
    </div>
  );
}

export default MeetingReadyCard;
