import { DeleteOutlined, SendOutlined } from "@ant-design/icons";
import { Button, Input } from "antd";
import dayjs from "dayjs";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { toast } from "react-toastify";

import { useAuth } from "@/contexts/AuthContext";

import { getMeetingErrorMessage } from "../../utils/meetingError";
import { useChat } from "../contexts/ChatContext";
import { useMeetingRoomState } from "../hooks/useMeetingRoomState";
import { useMyMeetingRole } from "../hooks/useMyMeetingRole";
import LinkedText from "../LinkedText";

const MAX_LENGTH = 2000;

function ChatPanel() {
  const { currentUser } = useAuth();
  const { messages, send, remove } = useChat();
  const { settings } = useMeetingRoomState();
  const { canModerate } = useMyMeetingRole();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const isLocked = !settings.allowChat && !canModerate;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const handleSend = async () => {
    const content = text.trim();
    if (!content || sending) return;

    setSending(true);
    // Emptied right away, so the next message can be typed meanwhile
    setText("");
    try {
      await send(content);
    } catch (error) {
      setText((typed) => typed || content);
      toast.error(getMeetingErrorMessage(error, "Không gửi được tin nhắn"));
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    // Enter also ends the word being composed by a Vietnamese input method
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing)
      return;
    event.preventDefault();
    handleSend();
  };

  const handleRemove = async (id: number) => {
    try {
      await remove(id);
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không xoá được tin nhắn"));
    }
  };

  return (
    <div className="flex h-full flex-col">
      <p className="mx-4 mt-0 mb-2 rounded-lg bg-[#3c4043] px-3 py-2 text-center text-xs text-[#bdc1c6]">
        Tin nhắn được lưu lại trong cuộc họp này. Người tham gia sau vẫn xem
        được.
      </p>

      <ul
        aria-label="Tin nhắn"
        className="m-0 min-h-0 flex-1 list-none overflow-y-auto px-4 py-2"
      >
        {messages.map((message, index) => {
          const previous = messages[index - 1];
          const isMine = message.userId === currentUser?.id;
          // Messages in a row from one person share the name and time
          const isFollowUp =
            previous?.userId === message.userId &&
            dayjs(message.createdAt).diff(previous.createdAt, "minute") < 1;

          return (
            <li
              key={message.id}
              className={`group ${isFollowUp ? "mt-1" : "mt-4 first:mt-0"}`}
            >
              {!isFollowUp && (
                <div className="flex items-baseline gap-2 text-xs">
                  <span className="truncate text-sm font-medium">
                    {isMine ? "Bạn" : message.fullName}
                  </span>
                  <span className="shrink-0 text-[#9aa0a6]">
                    {dayjs(message.createdAt).format("HH:mm")}
                  </span>
                </div>
              )}
              <div className="flex items-start gap-1">
                <p className="m-0 min-w-0 flex-1 text-sm break-words whitespace-pre-wrap">
                  <LinkedText text={message.content} />
                </p>
                {(isMine || canModerate) && (
                  <Button
                    type="text"
                    size="small"
                    icon={<DeleteOutlined />}
                    aria-label="Xoá tin nhắn"
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100"
                    onClick={() => handleRemove(message.id)}
                  />
                )}
              </div>
            </li>
          );
        })}
        <div ref={endRef} />
      </ul>

      <div className="flex items-end gap-2 p-4">
        <Input.TextArea
          aria-label="Gửi tin nhắn"
          placeholder={
            isLocked
              ? "Người tổ chức đã tắt tính năng nhắn tin"
              : "Gửi tin nhắn cho mọi người"
          }
          autoSize={{ minRows: 1, maxRows: 5 }}
          maxLength={MAX_LENGTH}
          disabled={isLocked}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <Button
          type="text"
          shape="circle"
          icon={<SendOutlined />}
          aria-label="Gửi"
          disabled={isLocked || !text.trim()}
          loading={sending}
          onClick={handleSend}
        />
      </div>
    </div>
  );
}

export default ChatPanel;
