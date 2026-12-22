import { Button, Input } from "antd";
import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";

import { getLoginUrl } from "@/helpers/session";

import { readGuestName, saveGuestName } from "../utils/guest";

const MIN_LENGTH = 2;
const MAX_LENGTH = 50;

interface GuestFormProps {
  title: string;
  /** Nobody can let the guest in before the meeting starts. */
  live: boolean;
  onAsk: (name: string) => void;
}

function GuestForm({ title, live, onAsk }: GuestFormProps) {
  const [name, setName] = useState(readGuestName);
  const trimmedName = name.trim();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!live || trimmedName.length < MIN_LENGTH) return;
    saveGuestName(trimmedName);
    onAsk(trimmedName);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full max-w-80 flex-col items-center gap-4"
    >
      <h1 className="m-0 text-3xl font-normal">Bạn tên là gì?</h1>
      <div className="max-w-full text-lg break-words">{title}</div>
      <Input
        size="large"
        aria-label="Tên của bạn"
        placeholder="Tên của bạn"
        autoComplete="name"
        maxLength={MAX_LENGTH}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button
        type="primary"
        shape="round"
        size="large"
        htmlType="submit"
        className="px-8"
        disabled={!live || trimmedName.length < MIN_LENGTH}
      >
        Yêu cầu tham gia
      </Button>
      {!live && (
        <p role="status" className="m-0 text-sm text-[#5f6368]">
          Đang chờ người tổ chức bắt đầu cuộc họp…
        </p>
      )}
      <Link to={getLoginUrl()} className="text-sm">
        Đăng nhập để tham gia bằng tài khoản
      </Link>
    </form>
  );
}

export default GuestForm;
