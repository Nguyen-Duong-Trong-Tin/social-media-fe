import {
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  FileTextOutlined,
  PlaySquareOutlined,
  RobotOutlined,
} from "@ant-design/icons";
import { Button, Popconfirm, Tooltip } from "antd";
import dayjs from "dayjs";

import type { IMeeting } from "@/interfaces/meeting.interface";

import { copyJoinUrl } from "../utils/copyJoinUrl";

interface MeetingListItemProps {
  meeting: IMeeting;
  isHost: boolean;
  canJoin: boolean;
  onJoin: () => void;
  onShowRecordings: () => void;
  onShowTranscript: () => void;
  onShowNotes: () => void;
  onEdit: () => void;
  onDelete: () => Promise<void>;
}

function MeetingListItem({
  meeting,
  isHost,
  canJoin,
  onJoin,
  onShowRecordings,
  onShowTranscript,
  onShowNotes,
  onEdit,
  onDelete,
}: MeetingListItemProps) {
  const time = meeting.live
    ? (meeting.liveStartedAt ?? meeting.scheduledStartAt)
    : meeting.scheduledStartAt;

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-xl border border-[#dadce0] bg-white p-4">
      <div className="min-w-0 flex-1 basis-52">
        <div className="flex items-center gap-2">
          {meeting.live && (
            <span className="shrink-0 rounded bg-[#fce8e6] px-1.5 py-0.5 text-[11px] font-medium text-[#c5221f]">
              Đang họp
            </span>
          )}
          <span className="truncate font-medium text-[#202124]">
            {meeting.title}
          </span>
        </div>
        <div className="mt-1 truncate text-sm text-[#5f6368]">
          {[
            time && dayjs(time).format("DD/MM HH:mm"),
            meeting.groupName,
            meeting.hostName,
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
      </div>

      <div className="flex items-center gap-1">
        {isHost && (
          <>
            <Tooltip title="Sửa">
              <Button
                type="text"
                shape="circle"
                icon={<EditOutlined />}
                aria-label={`Sửa ${meeting.title}`}
                onClick={onEdit}
              />
            </Tooltip>
            <Popconfirm
              title="Xoá cuộc họp này?"
              description="Đường liên kết sẽ không dùng được nữa."
              okText="Xoá"
              cancelText="Huỷ"
              okButtonProps={{ danger: true }}
              onConfirm={onDelete}
            >
              <Button
                type="text"
                shape="circle"
                icon={<DeleteOutlined />}
                title="Xoá"
                aria-label={`Xoá ${meeting.title}`}
              />
            </Popconfirm>
          </>
        )}
        {isHost && (
          <>
            <Tooltip title="Bản chép lời">
              <Button
                type="text"
                shape="circle"
                icon={<FileTextOutlined />}
                aria-label={`Bản chép lời của ${meeting.title}`}
                onClick={onShowTranscript}
              />
            </Tooltip>
            <Tooltip title="Ghi chú AI">
              <Button
                type="text"
                shape="circle"
                icon={<RobotOutlined />}
                aria-label={`Ghi chú AI của ${meeting.title}`}
                onClick={onShowNotes}
              />
            </Tooltip>
          </>
        )}
        <Tooltip title="Bản ghi">
          <Button
            type="text"
            shape="circle"
            icon={<PlaySquareOutlined />}
            aria-label={`Bản ghi của ${meeting.title}`}
            onClick={onShowRecordings}
          />
        </Tooltip>
        <Tooltip title="Sao chép đường liên kết">
          <Button
            type="text"
            shape="circle"
            icon={<CopyOutlined />}
            aria-label={`Sao chép đường liên kết của ${meeting.title}`}
            onClick={() => copyJoinUrl(meeting.code)}
          />
        </Tooltip>
        <Button
          type={meeting.live ? "primary" : "default"}
          disabled={!canJoin}
          onClick={onJoin}
        >
          Tham gia
        </Button>
      </div>
    </li>
  );
}

export default MeetingListItem;
