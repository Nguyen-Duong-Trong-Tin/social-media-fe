import { CopyOutlined } from "@ant-design/icons";
import { Button, Input, Modal, Select } from "antd";
import { useState } from "react";
import { toast } from "react-toastify";

import { inviteToMeeting } from "@/services/meetingApi";

import { copyJoinUrl } from "../utils/copyJoinUrl";
import { buildJoinUrl } from "../utils/meetingCode";
import { getMeetingErrorMessage } from "../utils/meetingError";
import UserSelect from "./UserSelect";
import type { SelectedUser } from "./UserSelect";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface InviteModalProps {
  open: boolean;
  code: string;
  /** Others can only share the link. */
  canInvite: boolean;
  /** Calls a person into the running meeting. */
  onCall: (user: SelectedUser) => void;
  onClose: () => void;
}

function InviteModal({
  open,
  code,
  canInvite,
  onCall,
  onClose,
}: InviteModalProps) {
  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      title="Thêm người"
    >
      <div className="flex flex-col gap-5 pt-1">
        {canInvite && (
          <InviteForm code={code} onCall={onCall} onDone={onClose} />
        )}
        <div className="flex flex-col gap-1.5">
          <span className="text-sm">Hoặc chia sẻ đường liên kết</span>
          <div className="flex gap-2">
            <Input
              readOnly
              value={buildJoinUrl(code)}
              aria-label="Đường liên kết cuộc họp"
              onFocus={(event) => event.target.select()}
            />
            <Button
              icon={<CopyOutlined />}
              aria-label="Sao chép đường liên kết"
              onClick={() => copyJoinUrl(code)}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}

interface InviteFormProps {
  code: string;
  onCall: (user: SelectedUser) => void;
  onDone: () => void;
}

function InviteForm({ code, onCall, onDone }: InviteFormProps) {
  const [users, setUsers] = useState<SelectedUser[]>([]);
  const [emails, setEmails] = useState<string[]>([]);
  const [sending, setSending] = useState(false);

  const handleEmails = (values: string[]) => {
    const valid = values.filter((value) => EMAIL_PATTERN.test(value.trim()));
    if (valid.length < values.length) toast.error("Email không đúng định dạng");
    setEmails(valid.map((value) => value.trim()));
  };

  const handleInvite = async () => {
    setSending(true);
    try {
      await inviteToMeeting(code, {
        userIds: users.map(({ id }) => id),
        emails,
      });
      toast.success("Đã gửi lời mời");
      onDone();
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không gửi được lời mời"));
      setSending(false);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm">Mời người đã có tài khoản</span>
        <UserSelect
          id="invite-users"
          value={users}
          onChange={setUsers}
          onCall={onCall}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm">Mời qua email</span>
        <Select
          id="invite-emails"
          mode="tags"
          open={false}
          suffixIcon={null}
          tokenSeparators={[",", ";", " "]}
          placeholder="Nhập email rồi nhấn Enter"
          value={emails}
          onChange={handleEmails}
        />
      </div>
      <Button
        type="primary"
        className="self-end"
        disabled={!users.length && !emails.length}
        loading={sending}
        onClick={handleInvite}
      >
        Gửi lời mời
      </Button>
    </>
  );
}

export default InviteModal;
