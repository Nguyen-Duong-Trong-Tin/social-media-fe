import { CopyOutlined } from "@ant-design/icons";
import { Button, Input, Modal } from "antd";

import { copyJoinUrl } from "../utils/copyJoinUrl";
import { buildJoinUrl } from "../utils/meetingCode";

interface MeetingLinkModalProps {
  /** The modal is open while there is a code. */
  code: string | null;
  onClose: () => void;
}

function MeetingLinkModal({ code, onClose }: MeetingLinkModalProps) {
  return (
    <Modal
      open={Boolean(code)}
      onCancel={onClose}
      footer={null}
      width={440}
      destroyOnHidden
      title="Đây là đường liên kết đến cuộc họp của bạn"
    >
      {code && (
        <div className="flex flex-col gap-3">
          <p className="m-0 text-[#5f6368]">
            Hãy lưu lại để dùng sau. Bạn có thể dùng đường liên kết này nhiều
            lần.
          </p>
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
      )}
    </Modal>
  );
}

export default MeetingLinkModal;
