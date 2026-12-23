import { KeyOutlined, UserOutlined } from "@ant-design/icons";
import { Dropdown } from "antd";
import type { MenuProps } from "antd";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "@/contexts/AuthContext";
import UserAvatar from "@/pages/Meet/components/UserAvatar";

import ChangePasswordDialog from "./ChangePasswordDialog";

function HeaderAccountMenu() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  if (!currentUser) return null;
  const { id, fullName, slug, avatar } = currentUser;

  const items: MenuProps["items"] = [
    {
      key: "profile",
      icon: <UserOutlined />,
      label: "Trang cá nhân",
      onClick: () => navigate(`/profile/${slug}`),
    },
    {
      key: "password",
      icon: <KeyOutlined />,
      label: "Đổi mật khẩu",
      onClick: () => setIsChangingPassword(true),
    },
  ];

  return (
    <>
      <Dropdown menu={{ items }} trigger={["click"]} placement="bottomRight">
        <button
          type="button"
          className="header-user"
          aria-label={`Tài khoản của ${fullName}`}
        >
          <UserAvatar userId={id} name={fullName} avatar={avatar} size={28} />
          <span className="header-user-name">{fullName}</span>
        </button>
      </Dropdown>
      <ChangePasswordDialog
        open={isChangingPassword}
        onClose={() => setIsChangingPassword(false)}
      />
    </>
  );
}

export default HeaderAccountMenu;
