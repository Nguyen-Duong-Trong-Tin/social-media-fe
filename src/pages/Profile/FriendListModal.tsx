import { SearchOutlined } from "@ant-design/icons";
import { Button, Empty, Input, Modal, Spin } from "antd";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { usePagedList } from "@/hooks/usePagedList";
import type { IUserBrief } from "@/interfaces/meeting.interface";
import UserAvatar from "@/pages/Meet/components/UserAvatar";
import { getFriends, getMutualFriends } from "@/services/friendApi";

const SEARCH_DELAY_MS = 300;

export type FriendListKind = "all" | "mutual";

interface FriendListItem {
  user: IUserBrief;
  mutualFriendCount: number;
}

const itemKey = ({ user }: FriendListItem) => user.id;

interface FriendListModalProps {
  userId: number;
  /** Closed when null. */
  kind: FriendListKind | null;
  onClose: () => void;
}

/** Everyone's friends, or those in common with the current user. */
function FriendListModal({ userId, kind, onClose }: FriendListModalProps) {
  return (
    <Modal
      title={kind === "mutual" ? "Bạn chung" : "Tất cả bạn bè"}
      open={kind !== null}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
    >
      {kind && <FriendList userId={userId} kind={kind} onLeave={onClose} />}
    </Modal>
  );
}

interface FriendListProps {
  userId: number;
  kind: FriendListKind;
  onLeave: () => void;
}

function FriendList({ userId, kind, onLeave }: FriendListProps) {
  const [searchText, setSearchText] = useState("");
  const [keyword, setKeyword] = useState("");

  useEffect(() => {
    const timeout = window.setTimeout(
      () => setKeyword(searchText.trim()),
      SEARCH_DELAY_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [searchText]);

  const load = useCallback(
    async (page: number, size: number) => {
      if (kind === "all") return getFriends({ userId, keyword, page, size });
      const result = await getMutualFriends(userId, { page, size });
      return {
        ...result,
        items: result.items.map((user) => ({ user, mutualFriendCount: 0 })),
      };
    },
    [userId, kind, keyword],
  );
  const { items, hasMore, loading, failed, reload, loadMore } =
    usePagedList<FriendListItem>({ load, keyOf: itemKey });

  return (
    <>
      {kind === "all" && (
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Tìm bạn bè"
          aria-label="Tìm bạn bè"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          className="mb-3"
        />
      )}

      <div className="max-h-[60vh] overflow-y-auto">
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {items.map(({ user, mutualFriendCount }) => (
            <li key={user.id}>
              <Link
                to={`/profile/${user.slug}`}
                onClick={onLeave}
                className="flex items-center gap-3 rounded-lg p-2 text-gray-900! hover:bg-gray-100!"
              >
                <UserAvatar
                  userId={user.id}
                  name={user.fullName}
                  avatar={user.avatar}
                  size={40}
                />
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {user.fullName}
                  </span>
                  {mutualFriendCount > 0 && (
                    <span className="text-sm text-gray-500">
                      {mutualFriendCount} bạn chung
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        {loading && <Spin className="w-full py-6" />}
        {!loading && failed && (
          <div className="py-6 text-center">
            Không tải được danh sách.{" "}
            <Button type="link" onClick={reload}>
              Thử lại
            </Button>
          </div>
        )}
        {!loading && !failed && !items.length && (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={keyword ? "Không tìm thấy ai" : "Chưa có bạn bè nào"}
          />
        )}
        {!loading && !failed && hasMore && (
          <div className="py-3 text-center">
            <Button onClick={loadMore}>Xem thêm</Button>
          </div>
        )}
      </div>
    </>
  );
}

export default FriendListModal;
