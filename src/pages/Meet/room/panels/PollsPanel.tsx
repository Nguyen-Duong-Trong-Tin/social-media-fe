import { DownloadOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Popconfirm, Radio } from "antd";
import { useState } from "react";
import { toast } from "react-toastify";

import { downloadFile } from "@/helpers/file";
import type { IMeetingPoll } from "@/interfaces/meeting.interface";
import { exportPolls } from "@/services/meetingApi";

import { getMeetingErrorMessage } from "../../utils/meetingError";
import { useActivities } from "../contexts/ActivitiesContext";
import { useMyMeetingRole } from "../hooks/useMyMeetingRole";
import { useMeetingUi } from "../MeetingUiContext";
import PollForm from "./PollForm";

function PollsPanel() {
  const { code, join } = useMeetingUi();
  const { canModerate } = useMyMeetingRole();
  const { polls } = useActivities();
  const [isCreating, setIsCreating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      downloadFile(await exportPolls(code, join.sessionId));
    } catch {
      toast.error("Không tải được kết quả bình chọn");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 px-4 pb-5">
      {canModerate &&
        (isCreating ? (
          <PollForm onDone={() => setIsCreating(false)} />
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setIsCreating(true)}
            >
              Tạo bình chọn
            </Button>
            {polls.length > 0 && (
              <Button
                icon={<DownloadOutlined />}
                loading={isExporting}
                onClick={handleExport}
              >
                Xuất CSV
              </Button>
            )}
          </div>
        ))}
      {!polls.length && !isCreating && (
        <p className="m-0 text-sm text-[#9aa0a6]">Chưa có bình chọn nào.</p>
      )}
      {[...polls].reverse().map((poll) => (
        <PollCard key={poll.id} poll={poll} />
      ))}
    </div>
  );
}

function PollCard({ poll }: { poll: IMeetingPoll }) {
  const { id, question, options, totalVotes, myOptionId, showResults } = poll;
  const { canModerate } = useMyMeetingRole();
  const { vote, close, removePoll } = useActivities();
  /** Shown as chosen while the vote is on its way. */
  const [chosenId, setChosenId] = useState<number | null>(null);
  const isOpen = poll.status === "OPEN";

  const run = async (action: () => Promise<void>, fallback: string) => {
    try {
      await action();
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, fallback));
    }
  };

  const handleVote = async (optionId: number) => {
    setChosenId(optionId);
    await run(() => vote(id, optionId), "Không gửi được bình chọn");
    setChosenId(null);
  };

  return (
    <article
      aria-label={question}
      className="flex flex-col gap-3 rounded-xl bg-[#3c4043] p-4 text-sm"
    >
      <h3 className="m-0 text-base font-medium break-words">{question}</h3>
      <Radio.Group
        className="flex! flex-col gap-3"
        value={chosenId ?? myOptionId}
        disabled={!isOpen || chosenId !== null}
        onChange={(event) => handleVote(event.target.value)}
      >
        {options.map(({ id: optionId, label, count }) => {
          const percent =
            count && totalVotes ? Math.round((count / totalVotes) * 100) : 0;
          return (
            <div key={optionId}>
              <Radio value={optionId} className="w-full! text-[#e8eaed]!">
                <span className="break-words">{label}</span>
              </Radio>
              {count !== null && (
                <div className="mt-1 flex items-center gap-2 pl-6 text-xs text-[#bdc1c6]">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#202124]">
                    <span
                      className="block h-full rounded-full bg-[#8ab4f8] transition-[width]"
                      style={{ width: `${percent}%` }}
                    />
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {percent}% ({count})
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </Radio.Group>
      <p className="m-0 text-xs text-[#9aa0a6]">
        {totalVotes} người đã bình chọn
        {!isOpen && " · Đã đóng"}
        {isOpen &&
          !showResults &&
          (canModerate
            ? " · Kết quả đang ẩn với người tham gia"
            : " · Kết quả hiện khi bình chọn đóng")}
      </p>
      {canModerate && (
        <div className="flex justify-end gap-2">
          {isOpen && (
            <Button
              size="small"
              onClick={() =>
                run(() => close(id), "Không đóng được bình chọn")
              }
            >
              Đóng
            </Button>
          )}
          <Popconfirm
            title="Xoá bình chọn này?"
            okText="Xoá"
            cancelText="Huỷ"
            okButtonProps={{ danger: true }}
            onConfirm={() =>
              run(() => removePoll(id), "Không xoá được bình chọn")
            }
          >
            <Button size="small" danger>
              Xoá
            </Button>
          </Popconfirm>
        </div>
      )}
    </article>
  );
}

export default PollsPanel;
