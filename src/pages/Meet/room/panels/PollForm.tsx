import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Input, Switch } from "antd";
import { useState } from "react";
import type { FormEvent } from "react";
import { toast } from "react-toastify";

import { getMeetingErrorMessage } from "../../utils/meetingError";
import { useActivities } from "../contexts/ActivitiesContext";

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 10;

function PollForm({ onDone }: { onDone: () => void }) {
  const { addPoll } = useActivities();
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);
  const [showResults, setShowResults] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const labels = options.map((option) => option.trim()).filter(Boolean);
  const hasTwins = new Set(labels).size < labels.length;
  const isReady =
    question.trim() && labels.length >= MIN_OPTIONS && !hasTwins;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isReady) return;

    setIsSaving(true);
    try {
      await addPoll({ question: question.trim(), options: labels, showResults });
      onDone();
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không tạo được bình chọn"));
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-xl bg-[#3c4043] p-4"
    >
      <Input.TextArea
        aria-label="Câu hỏi"
        placeholder="Câu hỏi"
        autoFocus
        autoSize={{ minRows: 1, maxRows: 4 }}
        maxLength={300}
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
      />
      {options.map((option, index) => (
        <div key={index} className="flex gap-1">
          <Input
            aria-label={`Đáp án ${index + 1}`}
            placeholder={`Đáp án ${index + 1}`}
            maxLength={200}
            value={option}
            onChange={(event) =>
              setOptions(
                options.map((old, other) =>
                  other === index ? event.target.value : old,
                ),
              )
            }
          />
          {options.length > MIN_OPTIONS && (
            <Button
              type="text"
              icon={<DeleteOutlined />}
              aria-label={`Xoá đáp án ${index + 1}`}
              onClick={() => 
                setOptions(options.filter((_, other) => other !== index))
              }
            />
          )}
        </div>
      ))}
      {hasTwins && (
        <p role="alert" className="m-0 text-xs text-[#f28b82]">
          Các đáp án phải khác nhau
        </p>
      )}
      {options.length < MAX_OPTIONS && (
        <Button
          type="link"
          icon={<PlusOutlined />}
          className="self-start px-0!"
          onClick={() => setOptions([...options, ""])}
        >
          Thêm đáp án
        </Button>
      )}
      <label className="flex items-center justify-between gap-4 text-sm">
        Hiển thị kết quả cho mọi người
        <Switch
          aria-label="Hiển thị kết quả cho mọi người"
          checked={showResults}
          onChange={setShowResults}
        />
      </label>
      <div className="flex justify-end gap-2">
        <Button type="text" onClick={onDone}>
          Huỷ
        </Button>
        <Button
          type="primary"
          htmlType="submit"
          disabled={!isReady}
          loading={isSaving}
        >
          Bắt đầu bình chọn
        </Button>
      </div>
    </form>
  );
}

export default PollForm;
