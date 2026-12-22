import { DownloadOutlined } from "@ant-design/icons";
import { Button, Modal, Table } from "antd";
import type { TableProps } from "antd";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

import { downloadFile } from "@/helpers/file";
import type {
  IMeetingAttendance,
  IMeetingSession,
} from "@/interfaces/meeting.interface";
import { exportAttendance, getAttendance } from "@/services/meetingApi";

import { getMeetingErrorMessage } from "../utils/meetingError";
import UserAvatar from "./UserAvatar";

const formatTime = (time: string | null) =>
  time ? dayjs(time).format("HH:mm:ss") : "Đang trong phòng";

const COLUMNS: TableProps<IMeetingAttendance>["columns"] = [
  {
    title: "Họ tên",
    dataIndex: "fullName",
    render: (_, { userId, fullName, avatar, email }) => (
      <div className="flex items-center gap-3">
        <UserAvatar userId={userId} name={fullName} avatar={avatar} />
        <div className="min-w-0">
          <div>{fullName}</div>
          <div className="text-xs text-[#5f6368]">{email}</div>
        </div>
      </div>
    ),
  },
  { title: "Vào lúc", dataIndex: "firstJoinedAt", render: formatTime },
  { title: "Rời lúc", dataIndex: "lastLeftAt", render: formatTime },
  {
    title: "Tổng thời gian (phút)",
    dataIndex: "totalSeconds",
    align: "right",
    render: (seconds: number) =>
      (seconds / 60).toLocaleString("vi-VN", { maximumFractionDigits: 1 }),
  },
  { title: "Số lần vào", dataIndex: "joinCount", align: "right" },
];

interface AttendanceModalProps {
  /** The modal is open while there is a session. */
  session: IMeetingSession | null;
  onClose: () => void;
}

function AttendanceModal({ session, onClose }: AttendanceModalProps) {
  return (
    <Modal
      open={Boolean(session)}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={820}
      title={
        session &&
        `Điểm danh: ${session.meetingTitle}, ${dayjs(session.startedAt).format("DD/MM/YYYY")}`
      }
    >
      {session && <AttendanceTable session={session} />}
    </Modal>
  );
}

function AttendanceTable({ session }: { session: IMeetingSession }) {
  const { meetingCode, id } = session;
  const [rows, setRows] = useState<IMeetingAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let ignore = false;
    getAttendance(meetingCode, id)
      .then((attendance) => {
        if (!ignore) setRows(attendance);
      })
      .catch((error: unknown) => {
        if (!ignore) {
          toast.error(getMeetingErrorMessage(error, "Không tải được điểm danh"));
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [meetingCode, id]);

  const handleExport = async () => {
    setExporting(true);
    try {
      downloadFile(await exportAttendance(meetingCode, id));
    } catch {
      toast.error("Không xuất được file điểm danh");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Button
        className="self-end"
        icon={<DownloadOutlined />}
        loading={exporting}
        onClick={handleExport}
      >
        Xuất CSV
      </Button>
      <Table<IMeetingAttendance>
        rowKey="userId"
        size="middle"
        loading={loading}
        columns={COLUMNS}
        dataSource={rows}
        pagination={{ pageSize: 20, hideOnSinglePage: true }}
        scroll={{ x: "max-content" }}
        locale={{ emptyText: "Chưa có ai tham gia" }}
      />
    </div>
  );
}

export default AttendanceModal;
