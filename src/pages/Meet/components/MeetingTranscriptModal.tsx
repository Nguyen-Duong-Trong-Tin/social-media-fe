import { DownloadOutlined } from "@ant-design/icons";
import { Button, Empty, Modal, Result, Select, Spin } from "antd";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

import { downloadFile } from "@/helpers/file";
import type {
  IMeetingSession,
  ITranscriptSegment,
} from "@/interfaces/meeting.interface";
import {
  exportTranscript,
  getMeetingSessions,
  getTranscript,
} from "@/services/meetingApi";

import { getMeetingErrorCode, getMeetingErrorMessage } from "../utils/meetingError";

interface MeetingTranscriptModalProps {
  /** The modal is open while there is a code. */
  code: string | null;
  /** The user chooses one when missing, which only hosts can. */
  sessionId?: number;
  onClose: () => void;
}

function MeetingTranscriptModal({
  code,
  sessionId,
  onClose,
}: MeetingTranscriptModalProps) {
  return (
    <Modal
      open={Boolean(code)}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={720}
      title="Bản chép lời"
    >
      {code &&
        (sessionId ? (
          <Transcript key={sessionId} code={code} sessionId={sessionId} />
        ) : (
          <SessionTranscripts key={code} code={code} />
        ))}
    </Modal>
  );
}

function SessionTranscripts({ code }: { code: string }) {
  const [sessions, setSessions] = useState<IMeetingSession[] | null>(null);
  const [selectedId, setSelectedId] = useState<number>();
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    getMeetingSessions(code)
      .then((all) => {
        if (ignore) return;
        const withTranscript = all.filter((session) => session.hasTranscript);
        setSessions(withTranscript);
        setSelectedId(withTranscript[0]?.id);
      })
      .catch((reason: unknown) => {
        if (!ignore) {
          setError(
            getMeetingErrorMessage(reason, "Không tải được các buổi họp"),
          );
        }
      });
    return () => {
      ignore = true;
    };
  }, [code]);

  if (error) return <Result status="info" title={error} />;
  if (!sessions) return <Spin className="my-10 w-full" />;
  if (!selectedId) return <NoTranscript />;
  return (
    <>
      <Select
        aria-label="Buổi họp"
        className="mb-3 w-full max-w-72"
        value={selectedId}
        onChange={setSelectedId}
        options={sessions.map(({ id, startedAt }) => ({
          value: id,
          label: `Buổi họp ${dayjs(startedAt).format("HH:mm DD/MM/YYYY")}`,
        }))}
      />
      <Transcript key={selectedId} code={code} sessionId={selectedId} />
    </>
  );
}

function NoTranscript() {
  return (
    <Empty
      image={Empty.PRESENTED_IMAGE_SIMPLE}
      description="Chưa có bản chép lời nào"
    />
  );
}

function Transcript({ code, sessionId }: { code: string; sessionId: number }) {
  const [segments, setSegments] = useState<ITranscriptSegment[] | null>(null);
  const [error, setError] = useState("");
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    let ignore = false;
    getTranscript(code, sessionId)
      .then((loaded) => {
        if (!ignore) setSegments(loaded);
      })
      .catch((reason: unknown) => {
        if (ignore) return;
        setError(
          getMeetingErrorCode(reason) === "ACCESS_DENIED"
            ? "Chỉ người đã tham dự mới xem được bản chép lời"
            : getMeetingErrorMessage(reason, "Không tải được bản chép lời"),
        );
      });
    return () => {
      ignore = true;
    };
  }, [code, sessionId]);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      downloadFile(await exportTranscript(code, sessionId));
    } catch {
      toast.error("Không tải xuống được bản chép lời");
    } finally {
      setIsExporting(false);
    }
  };

  if (error) return <Result status="info" title={error} />;
  if (!segments) return <Spin className="my-10 w-full" />;
  if (!segments.length) return <NoTranscript />;
  return (
    <div className="flex flex-col gap-3">
      <Button
        className="self-end"
        icon={<DownloadOutlined />}
        loading={isExporting}
        onClick={handleExport}
      >
        Tải file .txt
      </Button>
      <ul className="m-0 flex max-h-[60vh] list-none flex-col gap-3 overflow-y-auto p-0">
        {segments.map(({ id, fullName, text, spokenAt }) => (
          <li key={id}>
            <span className="font-medium">{fullName}</span>
            <span className="ml-2 text-xs text-[#5f6368]">
              {dayjs(spokenAt).format("HH:mm:ss")}
            </span>
            <p className="m-0 break-words">{text}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default MeetingTranscriptModal;
