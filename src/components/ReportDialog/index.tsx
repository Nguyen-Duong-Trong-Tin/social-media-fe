import { Form, Input, Modal, Radio } from "antd";
import { useState } from "react";
import { toast } from "react-toastify";

import type {
  ReportReason,
  ReportTargetType,
} from "@/interfaces/report.interface";
import { getErrorMessage } from "@/services/http";
import { createReport } from "@/services/reportApi";

const REASONS: { value: ReportReason; label: string }[] = [
  { value: "SPAM", label: "Spam, quảng cáo" },
  { value: "HARASSMENT", label: "Quấy rối, xúc phạm" },
  { value: "VIOLENCE", label: "Bạo lực" },
  { value: "SEXUAL_CONTENT", label: "Nội dung khiêu dâm" },
  { value: "FAKE_ACCOUNT", label: "Giả mạo" },
  { value: "OTHER", label: "Lý do khác" },
];

const TITLES: Record<ReportTargetType, string> = {
  USER: "Báo cáo người dùng",
  USER_ARTICLE: "Báo cáo bài viết",
  GROUP: "Báo cáo nhóm",
  GROUP_ARTICLE: "Báo cáo bài viết",
};

const ERRORS: Record<string, string> = {
  CANNOT_TARGET_SELF: "Bạn không thể báo cáo nội dung của chính mình",
  TOO_MANY_REQUESTS: "Bạn đã gửi quá nhiều báo cáo. Hãy thử lại sau ít phút",
  "Report target not found": "Nội dung này không còn nữa",
};

const MAX_NOTE_LENGTH = 500;

interface ReportDialogProps {
  open: boolean;
  onClose: () => void;
  targetType: ReportTargetType;
  /** Id of the Java backend. */
  targetId: number;
  /** Of the person or the group. */
  name?: string;
}

/**
 * Sends a report to the admins. The other side is never told.
 *
 * TODO: posts can be reported too (USER_ARTICLE, GROUP_ARTICLE), but their pages still use the old
 * backend, with other ids. Add the button there once they use the Java backend.
 */
function ReportDialog({
  open,
  onClose,
  targetType,
  targetId,
  name,
}: ReportDialogProps) {
  const [form] = Form.useForm<{ reason: ReportReason; note?: string }>();
  const [isSending, setIsSending] = useState(false);

  const send = async ({
    reason,
    note,
  }: {
    reason: ReportReason;
    note?: string;
  }) => {
    setIsSending(true);
    try {
      await createReport({
        targetType,
        targetId,
        reason,
        note: note?.trim() || undefined,
      });
      toast.success("Cảm ơn bạn. Chúng tôi sẽ xem xét.");
      onClose();
    } catch (error) {
      const code = getErrorMessage(error, "");
      if (code === "ALREADY_REPORTED") {
        toast.info("Bạn đã báo cáo nội dung này rồi");
        onClose();
      } else {
        toast.error(ERRORS[code] ?? "Không gửi được báo cáo, hãy thử lại");
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Modal
      open={open}
      title={TITLES[targetType]}
      okText="Gửi báo cáo"
      cancelText="Huỷ"
      okButtonProps={{ danger: true }}
      confirmLoading={isSending}
      onOk={form.submit}
      onCancel={onClose}
      destroyOnHidden
    >
      <p className="mb-4 text-gray-600">
        {name && <strong className="font-semibold">{name}. </strong>}
        Chỉ quản trị viên biết bạn đã gửi báo cáo này.
      </p>
      <Form
        form={form}
        layout="vertical"
        preserve={false}
        disabled={isSending}
        onFinish={send}
      >
        <Form.Item
          name="reason"
          label="Lý do"
          rules={[{ required: true, message: "Hãy chọn lý do" }]}
        >
          <Radio.Group className="flex! flex-col gap-2" options={REASONS} />
        </Form.Item>
        <Form.Item name="note" label="Ghi chú">
          <Input.TextArea
            rows={3}
            maxLength={MAX_NOTE_LENGTH}
            showCount
            placeholder="Cho chúng tôi biết thêm (không bắt buộc)"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export default ReportDialog;
