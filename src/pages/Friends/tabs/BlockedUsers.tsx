import { Button } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";

import { getFriendErrorMessage } from "@/helpers/friendError";
import { usePagedList } from "@/hooks/usePagedList";
import type { IBlockedUser } from "@/interfaces/friend.interface";
import UserAvatar from "@/pages/Meet/components/UserAvatar";
import { getBlockedUsers, unblockUser } from "@/services/friendApi";

import ListSection from "../ListSection";

const loadBlocked = (page: number, size: number) =>
  getBlockedUsers({ page, size });
const blockedKey = ({ user }: IBlockedUser) => user.id;

function BlockedUsers() {
  const { items, hasMore, loading, failed, reload, loadMore, remove } =
    usePagedList({ load: loadBlocked, keyOf: blockedKey });
  const [busyId, setBusyId] = useState<number | null>(null);

  const handleUnblock = async (userId: number) => {
    setBusyId(userId);
    try {
      await unblockUser(userId);
      remove(({ user }) => user.id === userId);
    } catch (error) {
      toast.error(getFriendErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ListSection
      title="Đã chặn"
      isEmpty={!items.length}
      emptyText="Bạn chưa chặn ai. Người bị chặn không tìm thấy và không kết bạn được với bạn"
      loading={loading}
      failed={failed}
      onRetry={reload}
      hasMore={hasMore}
      onLoadMore={loadMore}
    >
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {items.map(({ user, blockedAt }) => (
          <li
            key={user.id}
            className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-3"
          >
            <UserAvatar
              userId={user.id}
              name={user.fullName}
              avatar={user.avatar}
              size={44}
            />
            <div className="min-w-0 flex-1">
              <Link
                to={`/profile/${user.slug}`}
                className="block truncate font-semibold text-gray-900 hover:underline!"
              >
                {user.fullName}
              </Link>
              <span className="text-sm text-gray-500">
                Đã chặn ngày {dayjs(blockedAt).format("DD/MM/YYYY")}
              </span>
            </div>
            <Button
              disabled={busyId === user.id}
              onClick={() => handleUnblock(user.id)}
            >
              Bỏ chặn
            </Button>
          </li>
        ))}
      </ul>
    </ListSection>
  );
}

export default BlockedUsers;
