import {
  CheckOutlined,
  CloseOutlined,
  DownOutlined,
  EllipsisOutlined,
  FlagOutlined,
  StopOutlined,
  TeamOutlined,
  UserAddOutlined,
  UserDeleteOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";
import { Button, Dropdown, Modal } from "antd";
import type { MenuProps } from "antd";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import ReportDialog from "@/components/ReportDialog";
import { getFriendErrorCode, getFriendErrorMessage } from "@/helpers/friendError";
import {
  notifyRelationshipChange,
  useRelationshipChange,
} from "@/hooks/useRelationshipChange";
import { useSocialEvent } from "@/hooks/useSocialEvent";
import { useStartCall } from "@/hooks/useStartCall";
import type {
  IRelationship,
  RelationshipStatus,
} from "@/interfaces/friend.interface";
import {
  acceptFriendRequest,
  blockUser,
  cancelFriendRequest,
  declineFriendRequest,
  getRelationship,
  sendFriendRequest,
  unblockUser,
  unfriend,
} from "@/services/friendApi";

/** The button showed something that is no longer true. */
const OUTDATED_CODES = [
  "ALREADY_FRIENDS",
  "REQUEST_ALREADY_SENT",
  "REQUEST_NOT_PENDING",
  "NOT_FRIENDS",
];

interface FriendshipButtonProps {
  userId: number;
  name: string;
  avatar?: string | null;
  /** Loaded by the button when missing. */
  relationship?: IRelationship;
  /** The relationship changed, by the current user or by the other one. */
  onChange?: (relationship: IRelationship) => void;
  className?: string;
}

/** What the current user can do about their relationship with someone. */
function FriendshipButton({
  userId,
  name,
  avatar = null,
  relationship: given,
  onChange,
  className = "",
}: FriendshipButtonProps) {
  // Null until loaded, and when the other person cannot be reached
  const [relationship, setRelationship] = useState<IRelationship | null>(
    given ?? null,
  );
  const [isBusy, setIsBusy] = useState(false);
  const [isReporting, setIsReporting] = useState(false);
  const [modal, modalHolder] = Modal.useModal();
  const { startCall, isStarting } = useStartCall();

  const latestOnChange = useRef(onChange);
  useEffect(() => {
    latestOnChange.current = onChange;
  });

  // The card may show someone else by the time an answer arrives
  const currentUserId = useRef(userId);
  useEffect(() => {
    currentUserId.current = userId;
  }, [userId]);

  const sync = useCallback(async () => {
    const isCurrent = () => currentUserId.current === userId;
    try {
      const loaded = await getRelationship(userId);
      if (isCurrent()) setRelationship(loaded);
      return loaded;
    } catch {
      if (isCurrent()) setRelationship(null);
      return null;
    }
  }, [userId]);

  useEffect(() => {
    if (given) {
      setRelationship(given);
    } else {
      sync();
    }
  }, [given, sync]);

  useRelationshipChange((changed) => {
    if (changed.userId === userId) setRelationship(changed);
  });

  useSocialEvent(
    [
      "FRIEND_REQUEST_RECEIVED",
      "FRIEND_REQUEST_CANCELED",
      "FRIEND_REQUEST_ACCEPTED",
    ],
    async (event) => {
      const otherId =
        event.type === "FRIEND_REQUEST_RECEIVED"
          ? event.data.request.user.id
          : event.type === "FRIEND_REQUEST_ACCEPTED"
            ? event.data.user.id
            : event.data.userId;
      if (otherId !== userId) return;
      const loaded = await sync();
      if (loaded) latestOnChange.current?.(loaded);
    },
  );

  if (!relationship || relationship.status === "SELF") return null;

  const { status, requestId } = relationship;

  /** Shows the next status at once, and goes back when the request fails. */
  const change = async (
    next: RelationshipStatus,
    request: () => Promise<IRelationship | null>,
  ) => {
    const previous = relationship;
    setRelationship({ ...previous, status: next, requestId: null });
    setIsBusy(true);
    try {
      const changed = (await request()) ?? (await sync());
      if (!changed) return;
      notifyRelationshipChange(changed);
      latestOnChange.current?.(changed);
    } catch (error) {
      const code = getFriendErrorCode(error);
      if (code === "BLOCKED") {
        setRelationship(null);
        toast.error(getFriendErrorMessage(error));
        return;
      }
      setRelationship(previous);
      if (code !== "ALREADY_FRIENDS") toast.error(getFriendErrorMessage(error));
      if (OUTDATED_CODES.includes(code)) {
        const actual = await sync();
        if (actual) latestOnChange.current?.(actual);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const confirmUnfriend = () =>
    modal.confirm({
      title: `Huỷ kết bạn với ${name}?`,
      content: "Hai bạn sẽ không còn thấy bài viết dành cho bạn bè của nhau.",
      okText: "Huỷ kết bạn",
      okButtonProps: { danger: true },
      cancelText: "Đóng",
      onOk: () => {
        change("NONE", () => unfriend(userId));
      },
    });

  const confirmBlock = () =>
    modal.confirm({
      title: `Chặn ${name}?`,
      content:
        "Hai bạn sẽ không còn là bạn bè, không tìm thấy nhau và không xem được bài viết của nhau. Người này không được thông báo.",
      okText: "Chặn",
      okButtonProps: { danger: true },
      cancelText: "Đóng",
      onOk: () => {
        change("BLOCKED", () => blockUser(userId));
      },
    });

  const received: MenuProps["items"] = [
    {
      key: "accept",
      icon: <CheckOutlined />,
      label: "Xác nhận",
      onClick: () => {
        if (requestId) change("FRIENDS", () => acceptFriendRequest(requestId));
      },
    },
    {
      key: "decline",
      icon: <CloseOutlined />,
      label: "Xoá lời mời",
      onClick: () => {
        if (requestId) change("NONE", () => declineFriendRequest(requestId));
      },
    },
  ];

  const friends: MenuProps["items"] = [
    {
      key: "call",
      icon: <VideoCameraOutlined />,
      label: "Gọi video",
      disabled: isStarting,
      onClick: () => startCall([{ id: userId, fullName: name, avatar }]),
    },
    {
      key: "unfriend",
      icon: <UserDeleteOutlined />,
      label: "Huỷ kết bạn",
      onClick: confirmUnfriend,
    },
  ];

  const more: MenuProps["items"] = [
    {
      key: "report",
      icon: <FlagOutlined />,
      label: "Báo cáo",
      onClick: () => setIsReporting(true),
    },
    ...(status === "BLOCKED"
      ? []
      : [
          {
            key: "block",
            icon: <StopOutlined />,
            label: "Chặn",
            danger: true,
            onClick: confirmBlock,
          },
        ]),
  ];

  const mainClassName = "min-w-0 flex-1";

  return (
    <div className={`flex gap-2 ${className}`}>
      {modalHolder}
      <ReportDialog
        open={isReporting}
        onClose={() => setIsReporting(false)}
        targetType="USER"
        targetId={userId}
        name={name}
      />

      {status === "NONE" && (
        <Button
          type="primary"
          icon={<UserAddOutlined />}
          disabled={isBusy}
          className={mainClassName}
          onClick={() => change("REQUEST_SENT", () => sendFriendRequest(userId))}
        >
          Thêm bạn bè
        </Button>
      )}

      {status === "REQUEST_SENT" && (
        <Button
          disabled={isBusy}
          className={mainClassName}
          onClick={() => {
            if (requestId) change("NONE", () => cancelFriendRequest(requestId));
          }}
        >
          Huỷ lời mời
        </Button>
      )}

      {status === "REQUEST_RECEIVED" && (
        <Dropdown menu={{ items: received }} trigger={["click"]}>
          <Button type="primary" disabled={isBusy} className={mainClassName}>
            Phản hồi <DownOutlined className="text-xs" />
          </Button>
        </Dropdown>
      )}

      {status === "FRIENDS" && (
        <Dropdown menu={{ items: friends }} trigger={["click"]}>
          <Button
            icon={<TeamOutlined />}
            disabled={isBusy}
            className={mainClassName}
          >
            Bạn bè <DownOutlined className="text-xs" />
          </Button>
        </Dropdown>
      )}

      {status === "BLOCKED" && (
        <Button
          disabled={isBusy}
          className={mainClassName}
          onClick={() => change("NONE", () => unblockUser(userId))}
        >
          Bỏ chặn
        </Button>
      )}

      <Dropdown menu={{ items: more }} trigger={["click"]}>
        <Button
          icon={<EllipsisOutlined />}
          disabled={isBusy}
          aria-label={`Thêm lựa chọn với ${name}`}
        />
      </Dropdown>
    </div>
  );
}

export default FriendshipButton;
