import { ReloadOutlined } from "@ant-design/icons";
import { Alert, Button, Empty, Modal, Result, Spin } from "antd";
import dayjs from "dayjs";
import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";

import type { IMeetingNotes } from "@/interfaces/meeting.interface";
import { generateNotes, getNotes } from "@/services/meetingApi";

import {
  getMeetingErrorCode,
  getMeetingErrorMessage,
} from "../utils/meetingError";
import { NOTES_PRIVACY_NOTICE } from "../utils/notes";
import SessionPicker from "./SessionPicker";

const NotesMarkdown = lazy(() => import("./NotesMarkdown"));

const POLL_MS = 3000;

interface MeetingNotesModalProps {
  /** The modal is open while there is a code. */
  code: string | null;
  /** The user chooses one when missing, which only hosts can. */
  sessionId?: number;
  /** The user has host rights: they can have the notes made (again). */
  canGenerate: boolean;
  onClose: () => void;
}

function MeetingNotesModal({
  code,
  sessionId,
  canGenerate,
  onClose,
}: MeetingNotesModalProps) {
  return (
    <Modal
      open={Boolean(code)}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={720}
      title="Ghi chú AI"
    >
      {code &&
        (sessionId ? (
          <Notes
            key={sessionId}
            code={code}
            sessionId={sessionId}
            canGenerate={canGenerate}
          />
        ) : (
          <SessionPicker
            key={code}
            code={code}
            canPick={({ endedAt }) => Boolean(endedAt)}
            empty={
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Chưa có buổi họp nào kết thúc"
              />
            }
          >
            {({ id }) => (
              <Notes
                key={id}
                code={code}
                sessionId={id}
                canGenerate={canGenerate}
              />
            )}
          </SessionPicker>
        ))}
    </Modal>
  );
}

interface NotesProps {
  code: string;
  sessionId: number;
  canGenerate: boolean;
}

function Notes({ code, sessionId, canGenerate }: NotesProps) {
  // Undefined until loaded, null when nobody asked for notes
  const [notes, setNotes] = useState<IMeetingNotes | null>();
  const [error, setError] = useState("");
  const [isStarting, setIsStarting] = useState(false);
  const isWaiting =
    notes?.status === "PENDING" || notes?.status === "PROCESSING";

  const load = useCallback(
    () => getNotes(code, sessionId).then(setNotes),
    [code, sessionId],
  );

  useEffect(() => {
    load().catch((reason: unknown) =>
      setError(
        getMeetingErrorCode(reason) === "ACCESS_DENIED"
          ? "Chỉ người đã tham dự mới xem được ghi chú"
          : getMeetingErrorMessage(reason, "Không tải được ghi chú"),
      ),
    );
  }, [load]);

  useEffect(() => {
    if (!isWaiting) return;
    // A failed one is made up for by the next
    const interval = window.setInterval(
      () => load().catch(() => undefined),
      POLL_MS,
    );
    return () => window.clearInterval(interval);
  }, [isWaiting, load]);

  const handleGenerate = async () => {
    setIsStarting(true);
    try {
      setNotes(await generateNotes(code, sessionId));
    } catch (reason) {
      toast.error(getMeetingErrorMessage(reason, "Không tạo được ghi chú"));
    } finally {
      setIsStarting(false);
    }
  };

  if (error) return <Result status="info" title={error} />;
  if (notes === undefined) return <Spin className="my-10 w-full" />;
  if (isWaiting) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 py-10">
        <Spin />
        {notes.status === "PENDING"
          ? "Ghi chú sẽ được tạo ngay sau khi cuộc họp kết thúc…"
          : "AI đang viết ghi chú…"}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {notes?.status === "FAILED" && (
        <Alert
          type="error"
          showIcon
          title={notes.error ?? "Không tạo được ghi chú"}
        />
      )}
      {notes?.contentMarkdown && (
        <>
          <div className="max-h-[60vh] overflow-y-auto">
            <Suspense fallback={<Spin className="my-10 w-full" />}>
              <NotesMarkdown content={notes.contentMarkdown} />
            </Suspense>
          </div>
          <p className="m-0 text-xs text-[#5f6368]">
            Do AI ({notes.model}) tạo từ{" "}
            {notes.source === "AUDIO" ? "bản ghi âm" : "bản chép lời"} lúc{" "}
            {dayjs(notes.updatedAt).format("HH:mm DD/MM/YYYY")}, có thể có sai
            sót.
          </p>
        </>
      )}
      {!notes && (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Buổi họp này chưa có ghi chú"
        />
      )}
      {canGenerate && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[#5f6368]">{NOTES_PRIVACY_NOTICE}</span>
          <Button
            icon={<ReloadOutlined />}
            loading={isStarting}
            onClick={handleGenerate}
          >
            {notes ? "Tạo lại" : "Tạo ghi chú"}
          </Button>
        </div>
      )}
    </div>
  );
}

export default MeetingNotesModal;
