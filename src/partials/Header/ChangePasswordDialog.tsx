import { Form, Input, Modal } from "antd";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage } from "@/services/http";
import { changePassword } from "@/services/userApi";

const MIN_LENGTH = 8;

const ERRORS: Record<string, string> = {
  WRONG_CURRENT_PASSWORD: "Mật khẩu hiện tại không đúng",
  WEAK_PASSWORD: `Mật khẩu mới cần ít nhất ${MIN_LENGTH} ký tự`,
  "New password is too long": "Mật khẩu mới quá dài",
};

const getMessage = (error: unknown) => {
  const code = getErrorMessage(error, "");
  if (code.startsWith("Too many")) {
    return "Bạn đã nhập sai quá nhiều lần. Hãy thử lại sau ít phút";
  }
  return ERRORS[code] ?? "Không đổi được mật khẩu, hãy thử lại";
};

interface Passwords {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

function ChangePasswordDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [form] = Form.useForm<Passwords>();
  const [isSaving, setIsSaving] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const save = async ({ currentPassword, newPassword }: Passwords) => {
    setIsSaving(true);
    try {
      await changePassword({ currentPassword, newPassword });
      onClose();
      // The old session no longer works, here either
      await logout();
      toast.success("Đã đổi mật khẩu. Hãy đăng nhập lại.");
      navigate("/login");
    } catch (error) {
      toast.error(getMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Đổi mật khẩu"
      okText="Đổi mật khẩu"
      cancelText="Huỷ"
      confirmLoading={isSaving}
      onOk={form.submit}
      onCancel={onClose}
      destroyOnHidden
    >
      <p className="mb-4 text-gray-600">
        Bạn sẽ bị đăng xuất khỏi mọi thiết bị và cần đăng nhập lại.
      </p>
      <Form
        form={form}
        layout="vertical"
        preserve={false}
        disabled={isSaving}
        onFinish={save}
      >
        <Form.Item
          name="currentPassword"
          label="Mật khẩu hiện tại"
          rules={[{ required: true, message: "Hãy nhập mật khẩu hiện tại" }]}
        >
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Form.Item
          name="newPassword"
          label="Mật khẩu mới"
          rules={[
            { required: true, message: "Hãy nhập mật khẩu mới" },
            { min: MIN_LENGTH, message: ERRORS.WEAK_PASSWORD },
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item
          name="confirmPassword"
          label="Nhập lại mật khẩu mới"
          dependencies={["newPassword"]}
          rules={[
            { required: true, message: "Hãy nhập lại mật khẩu mới" },
            ({ getFieldValue }) => ({
              validator: (_, value?: string) =>
                !value || value === getFieldValue("newPassword")
                  ? Promise.resolve()
                  : Promise.reject(new Error("Hai mật khẩu không giống nhau")),
            }),
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export default ChangePasswordDialog;
