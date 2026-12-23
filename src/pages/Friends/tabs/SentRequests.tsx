import { Button } from "antd";
import { useState } from "react";
import { toast } from "react-toastify";

import UserCard from "@/components/UserCard";
import { getFriendErrorCode, getFriendErrorMessage } from "@/helpers/friendError";
import { usePagedList } from "@/hooks/usePagedList";
import { useSocialEvent } from "@/hooks/useSocialEvent";
import type { IFriendRequest } from "@/interfaces/friend.interface";
import { cancelFriendRequest, getSentRequests } from "@/services/friendApi";

import CardGrid from "../CardGrid";
import ListSection from "../ListSection";

const loadRequests = (page: number, size: number) =>
  getSentRequests({ page, size });
const requestKey = ({ id }: IFriendRequest) => id;

function SentRequests() {
  const { items, hasMore, loading, failed, reload, loadMore, remove } =
    usePagedList({ load: loadRequests, keyOf: requestKey });
  const [busyId, setBusyId] = useState<number | null>(null);

  useSocialEvent("FRIEND_REQUEST_ACCEPTED", ({ data }) =>
    remove(({ user }) => user.id === data.user.id),
  );

  const handleCancel = async (id: number) => {
    setBusyId(id);
    try {
      await cancelFriendRequest(id);
      remove((request) => request.id === id);
    } catch (error) {
      toast.error(getFriendErrorMessage(error));
      if (getFriendErrorCode(error) === "REQUEST_NOT_PENDING") {
        remove((request) => request.id === id);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ListSection
      title="Lời mời đã gửi"
      isEmpty={!items.length}
      emptyText="Lời mời bạn gửi sẽ ở đây cho đến khi được trả lời"
      loading={loading}
      failed={failed}
      onRetry={reload}
      hasMore={hasMore}
      onLoadMore={loadMore}
    >
      <CardGrid>
        {items.map(({ id, user, mutualFriendCount }) => (
          <UserCard
            key={id}
            user={user}
            mutualFriendCount={mutualFriendCount}
            actions={
              <Button disabled={busyId === id} onClick={() => handleCancel(id)}>
                Huỷ lời mời
              </Button>
            }
          />
        ))}
      </CardGrid>
    </ListSection>
  );
}

export default SentRequests;
