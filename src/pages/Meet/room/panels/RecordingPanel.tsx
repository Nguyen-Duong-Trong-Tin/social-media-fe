import { Button, Popconfirm } from "antd";
import dayjs from "dayjs";
import { useEffect, useState } from "react";

import { formatClock } from "@/helpers/duration";
import { getMeetingRecordings } from "@/services/meetingApi";

import { useRecording } from "../contexts/RecordingContext";
import { useMyMeetingRole } from "../hooks/useMyMeetingRole";
import { useMeetingUi } from "../MeetingUiContext";

function RecordingPanel() {
  const { canModerate } = useMyMeetingRole();
  const { isRecording, isBusy, start, stop } = useRecording();

  return (
    <div className="flex flex-col gap-5 px-5 pb-5">
      <p className="m-0 text-sm text-[#bdc1c6]">
        Bản ghi gồm người đang nói và nội dung trình bày. Mọi người trong cuộc
        gọi sẽ được thông báo.
      </p>
      {isRecording && <RecordingTimer />}
      {!canModerate ? (
        <p className="m-0 text-sm text-[#9aa0a6]">
          Chỉ người tổ chức mới ghi lại được cuộc họp.
        </p>
      ) : isRecording ? (
        <Popconfirm
          key="stop"
          title="Dừng ghi cuộc họp?"
          okText="Dừng ghi"
          cancelText="Huỷ"
          onConfirm={stop}
        >
          <Button danger size="large" loading={isBusy}>
            Dừng ghi
          </Button>
        </Popconfirm>
      ) : (
        <Popconfirm
          key="start"
          title="Bắt đầu ghi?"
          description="Hãy đảm bảo mọi người đồng ý được ghi hình."
          okText="Bắt đầu"
          cancelText="Huỷ"
          onConfirm={start}
        >
          <Button type="primary" size="large" loading={isBusy}>
            Bắt đầu ghi
          </Button>
        </Popconfirm>
      )}
    </div>
  );
}

function RecordingTimer() {
  const { code, join } = useMeetingUi();
  const { recordingId } = useRecording();
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // The metadata of the room does not tell since when
  useEffect(() => {
    let ignore = false;
    getMeetingRecordings(code, join.sessionId)
      .then((recordings) => {
        const current = recordings.find(({ id }) => id === recordingId);
        if (!ignore && current) {
          setStartedAt(current.startedAt ?? current.createdAt);
        }
      })
      // Only the time is missing then
      .catch(() => undefined);
    return () => {
      ignore = true;
    };
  }, [code, join.sessionId, recordingId]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-3 rounded-xl bg-[#3c4043] p-4">
      <span className="size-3 animate-pulse rounded-full bg-[#ea4335]" />
      <span className="flex-1">Đang ghi</span>
      {startedAt && (
        <span role="timer" className="tabular-nums">
          {formatClock((now - dayjs(startedAt).valueOf()) / 1000)}
        </span>
      )}
    </div>
  );
}

export default RecordingPanel;
