import {
  CheckOutlined,
  DeleteOutlined,
  EyeInvisibleOutlined,
  EyeOutlined,
  LikeFilled,
  LikeOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import { Button, Input, Segmented, Tooltip } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import type { ReactNode } from "react";
import { toast } from "react-toastify";

import { useAuth } from "@/contexts/AuthContext";
import type { IMeetingQuestion } from "@/interfaces/meeting.interface";

import { getMeetingErrorMessage } from "../../utils/meetingError";
import { useActivities } from "../contexts/ActivitiesContext";
import { useMyMeetingRole } from "../hooks/useMyMeetingRole";
import LinkedText from "../LinkedText";

const MAX_LENGTH = 1000;

type Order = "popular" | "newest";

const ORDERS: { value: Order; label: string }[] = [
  { value: "popular", label: "Phổ biến" },
  { value: "newest", label: "Mới nhất" },
];

function QuestionsPanel() {
  const { questions, ask } = useActivities();
  const [order, setOrder] = useState<Order>("popular");
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const sorted = [...questions].sort((a, b) =>
    order === "popular"
      ? b.upvoteCount - a.upvoteCount || b.id - a.id
      : b.id - a.id,
  );
  const open = sorted.filter(({ answered }) => !answered);
  const answered = sorted.filter((question) => question.answered);

  const handleAsk = async () => {
    const content = text.trim();
    if (!content) return;

    setIsSending(true);
    try {
      await ask(content);
      setText("");
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không gửi được câu hỏi"));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 px-4 pb-5">
      <div className="flex flex-col gap-2">
        <Input.TextArea
          aria-label="Đặt câu hỏi"
          placeholder="Đặt câu hỏi"
          autoSize={{ minRows: 2, maxRows: 6 }}
          maxLength={MAX_LENGTH}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Button
          type="primary"
          className="self-end"
          disabled={!text.trim()}
          loading={isSending}
          onClick={handleAsk}
        >
          Gửi câu hỏi
        </Button>
      </div>

      {questions.length > 0 ? (
        <Segmented
          block
          aria-label="Sắp xếp"
          options={ORDERS}
          value={order}
          onChange={setOrder}
        />
      ) : (
        <p className="m-0 text-sm text-[#9aa0a6]">Chưa có câu hỏi nào.</p>
      )}
      <QuestionList label="Chưa trả lời" questions={open} />
      {answered.length > 0 && (
        <section>
          <h3 className="mt-0 mb-2 text-sm font-medium">
            Đã trả lời ({answered.length})
          </h3>
          <QuestionList label="Đã trả lời" questions={answered} />
        </section>
      )}
    </div>
  );
}

interface QuestionListProps {
  label: string;
  questions: IMeetingQuestion[];
}

function QuestionList({ label, questions }: QuestionListProps) {
  if (!questions.length) return null;
  return (
    <ul
      aria-label={label}
      className="m-0 flex list-none flex-col gap-3 p-0"
    >
      {questions.map((question) => (
        <QuestionItem key={question.id} question={question} />
      ))}
    </ul>
  );
}

function QuestionItem({ question }: { question: IMeetingQuestion }) {
  const { id, userId, fullName, content, answered, hidden, createdAt } =
    question;
  const { currentUser } = useAuth();
  const { canModerate } = useMyMeetingRole();
  const { toggleUpvote, setAnswered, setHidden, removeQuestion } =
    useActivities();
  const [isBusy, setIsBusy] = useState(false);
  const isMine = userId === currentUser?.id;

  const run = async (action: () => Promise<void>) => {
    setIsBusy(true);
    try {
      await action();
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không thực hiện được"));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <li
      className={`rounded-xl bg-[#3c4043] p-3 text-sm ${hidden ? "opacity-60" : ""}`}
    >
      <div className="flex items-baseline gap-2">
        <span className="truncate font-medium">
          {isMine ? "Bạn" : fullName}
        </span>
        <span className="shrink-0 text-xs text-[#9aa0a6]">
          {dayjs(createdAt).format("HH:mm")}
          {hidden && " · Đã ẩn"}
        </span>
      </div>
      <p className="mt-1 mb-2 break-words whitespace-pre-wrap">
        <LinkedText text={content} />
      </p>
      <div className="flex items-center gap-1">
        <Button
          size="small"
          type="text"
          icon={question.upvotedByMe ? <LikeFilled /> : <LikeOutlined />}
          aria-label="Bình chọn cho câu hỏi"
          aria-pressed={Boolean(question.upvotedByMe)}
          className={question.upvotedByMe ? "text-[#8ab4f8]!" : ""}
          disabled={isBusy}
          onClick={() => run(() => toggleUpvote(id))}
        >
          {question.upvoteCount}
        </Button>
        <span className="flex-1" />
        {canModerate && (
          <>
            <ActionButton
              label={answered ? "Chưa trả lời" : "Đã trả lời"}
              icon={answered ? <UndoOutlined /> : <CheckOutlined />}
              disabled={isBusy}
              onClick={() => run(() => setAnswered(id, !answered))}
            />
            <ActionButton
              label={hidden ? "Hiện lại" : "Ẩn"}
              icon={hidden ? <EyeOutlined /> : <EyeInvisibleOutlined />}
              disabled={isBusy}
              onClick={() => run(() => setHidden(id, !hidden))}
            />
          </>
        )}
        {(isMine || canModerate) && (
          <ActionButton
            label="Xoá"
            icon={<DeleteOutlined />}
            disabled={isBusy}
            onClick={() => run(() => removeQuestion(id))}
          />
        )}
      </div>
    </li>
  );
}

interface ActionButtonProps {
  label: string;
  icon: ReactNode;
  disabled: boolean;
  onClick: () => void;
}

function ActionButton({ label, ...props }: ActionButtonProps) {
  return (
    <Tooltip title={label}>
      <Button type="text" size="small" aria-label={label} {...props} />
    </Tooltip>
  );
}

export default QuestionsPanel;
