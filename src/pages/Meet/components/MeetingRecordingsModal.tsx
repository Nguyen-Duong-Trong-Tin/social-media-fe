import {
  DeleteOutlined,
  DownloadOutlined,
  PlayCircleOutlined,
} from "@ant-design/icons";
import { Button, Empty, Modal, Popconfirm, Result, Spin, Tag } from "antd";
import dayjs from "dayjs";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import { formatClock } from "@/helpers/duration";
import type {
  IMeetingRecording,
  MeetingRecordingStatus,
} from "@/interfaces/meeting.interface";
import {
  deleteRecording,
  getMeeting,
  getMeetingRecordings,
  getRecordingPlaybackUrl,
} from "@/services/meetingApi";

import { getMeetingErrorMessage } from "../utils/meetingError";
import { hasHostRights } from "../utils/roomMetadata";

const POLL_MS = 10000;
/** An error this soon after getting the link does not come from its expiry. */
const FRESH_LINK_MS = 10000;

const STATUSES: Record<
  MeetingRecordingStatus,
  { label: string; color: string }
> = {
  STARTING: { label: "Đang xử lý", color: "processing" },
  RECORDING: { label: "Đang xử lý", color: "processing" },
  READY: { label: "Sẵn sàng", color: "success" },
  FAILED: { label: "Lỗi", color: "error" },
};

const isProcessing = ({ status }: IMeetingRecording) =>
  status === "STARTING" || status === "RECORDING";

const formatSize = (bytes: number) =>
  `${(bytes / 1024 / 1024).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} MB`;

interface MeetingRecordingsModalProps {
  /** The modal is open while there is a code. */
  code: string | null;
  /** All sessions of the meeting when missing. */
  sessionId?: number;
  onClose: () => void;
}

function MeetingRecordingsModal({
  code,
  sessionId,
  onClose,
}: MeetingRecordingsModalProps) {
  return (
    <Modal
      open={Boolean(code)}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={760}
      title="Bản ghi cuộc họp"
    >
      {code && (
        <RecordingList
          key={`${code}-${sessionId}`}
          code={code}
          sessionId={sessionId}
        />
      )}
    </Modal>
  );
}

interface RecordingListProps {
  code: string;
  sessionId?: number;
}

function RecordingList({ code, sessionId }: RecordingListProps) {
  const [recordings, setRecordings] = useState<IMeetingRecording[] | null>(
    null,
  );
  const [error, setError] = useState("");
  const [canDelete, setCanDelete] = useState(false);
  const [playingId, setPlayingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      setRecordings(await getMeetingRecordings(code, sessionId));
      setError("");
    } catch (reason) {
      setError(getMeetingErrorMessage(reason, "Không tải được bản ghi"));
    }
  }, [code, sessionId]);

  useEffect(() => {
    load();
    getMeeting(code)
      .then(({ myRole }) => setCanDelete(hasHostRights(myRole)))
      // Only the delete buttons are missing then
      .catch(() => setCanDelete(false));
  }, [load, code]);

  const mustPoll = recordings?.some(isProcessing) ?? false;
  useEffect(() => {
    if (!mustPoll) return;
    const interval = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(interval);
  }, [mustPoll, load]);

  const handleDownload = async (id: number) => {
    try {
      const { url } = await getRecordingPlaybackUrl(id, true);
      // The storage answers with an attachment, so this page stays open
      window.location.assign(url);
    } catch (reason) {
      toast.error(getMeetingErrorMessage(reason, "Không tải xuống được"));
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteRecording(id);
      setPlayingId((current) => (current === id ? null : current));
      toast.success("Đã xoá bản ghi");
    } catch (reason) {
      toast.error(getMeetingErrorMessage(reason, "Không xoá được bản ghi"));
    }
    await load();
  };

  // A failed refresh keeps the list that is already there
  if (!recordings) {
    return error ? (
      <Result status="info" title={error} />
    ) : (
      <Spin className="my-10 w-full" />
    );
  }
  if (!recordings.length) {
    return (
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description="Chưa có bản ghi nào"
      />
    );
  }

  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0 pt-2">
      {recordings.map((recording) => {
        const { id, status, durationSeconds, sizeBytes } = recording;
        const time = dayjs(recording.startedAt ?? recording.createdAt).format(
          "HH:mm DD/MM/YYYY",
        );
        const { label, color } = STATUSES[status];
        return (
          <li key={id} className="rounded-xl border border-[#dadce0] p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1 basis-52">
                <div className="flex items-center gap-2 font-medium">
                  {time}
                  <Tag color={color}>{label}</Tag>
                </div>
                <div className="mt-1 text-sm text-[#5f6368]">
                  {[
                    durationSeconds !== null && formatClock(durationSeconds),
                    sizeBytes !== null && formatSize(sizeBytes),
                    recording.startedByName,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {status === "READY" && (
                  <>
                    <Button
                      icon={<PlayCircleOutlined />}
                      aria-label={`${playingId === id ? "Đóng" : "Xem"} bản ghi ${time}`}
                      onClick={() => setPlayingId(playingId === id ? null : id)}
                    >
                      {playingId === id ? "Đóng" : "Xem"}
                    </Button>
                    <Button
                      icon={<DownloadOutlined />}
                      aria-label={`Tải xuống bản ghi ${time}`}
                      onClick={() => handleDownload(id)}
                    >
                      Tải xuống
                    </Button>
                  </>
                )}
                {canDelete && !isProcessing(recording) && (
                  <Popconfirm
                    title="Xoá bản ghi này?"
                    description="Bạn sẽ không thể khôi phục lại."
                    okText="Xoá"
                    cancelText="Huỷ"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => handleDelete(id)}
                  >
                    <Button
                      danger
                      icon={<DeleteOutlined />}
                      aria-label={`Xoá bản ghi ${time}`}
                    >
                      Xoá
                    </Button>
                  </Popconfirm>
                )}
              </div>
            </div>
            {playingId === id && <RecordingPlayer id={id} />}
          </li>
        );
      })}
    </ul>
  );
}

/** Links expire after a while: a new one is fetched when that stops the video. */
function RecordingPlayer({ id }: { id: number }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const loadedAtRef = useRef(0);
  const resumeAtRef = useRef(0);

  const loadUrl = useCallback(async () => {
    setError("");
    try {
      const { url: signedUrl } = await getRecordingPlaybackUrl(id);
      loadedAtRef.current = Date.now();
      setUrl(signedUrl);
    } catch (reason) {
      setError(getMeetingErrorMessage(reason, "Không mở được bản ghi"));
    }
  }, [id]);

  useEffect(() => {
    loadUrl();
  }, [loadUrl]);

  const handleError = () => {
    resumeAtRef.current = videoRef.current?.currentTime ?? 0;
    if (Date.now() - loadedAtRef.current > FRESH_LINK_MS) {
      loadUrl();
    } else {
      setError("Không phát được bản ghi");
    }
  };

  if (error) {
    return (
      <div className="mt-4 flex flex-col items-center gap-3 rounded-lg bg-[#f1f3f4] p-6">
        {error}
        <Button onClick={loadUrl}>Thử lại</Button>
      </div>
    );
  }
  if (!url) return <Spin className="mt-4 w-full" />;
  return (
    <video
      ref={videoRef}
      src={url}
      controls
      autoPlay
      playsInline
      aria-label="Bản ghi cuộc họp"
      className="mt-4 aspect-video w-full rounded-lg bg-black"
      onLoadedMetadata={(event) => {
        event.currentTarget.currentTime = resumeAtRef.current;
      }}
      onError={handleError}
    />
  );
}

export default MeetingRecordingsModal;
