import { Button } from "antd";
import { useState } from "react";
import type { ReactNode } from "react";
import { toast } from "react-toastify";

import UserCard from "@/components/UserCard";
import { getFriendErrorCode, getFriendErrorMessage } from "@/helpers/friendError";
import { usePagedList } from "@/hooks/usePagedList";
import { useReconnect } from "@/hooks/useReconnect";
import {
  notifyRelationshipChange,
  useRelationshipChange,
} from "@/hooks/useRelationshipChange";
import { useSocialEvent } from "@/hooks/useSocialEvent";
import type { IFriendRequest } from "@/interfaces/friend.interface";
import {
  acceptFriendRequest,
  declineFriendRequest,
  getReceivedRequests,
  getRelationship,
} from "@/services/friendApi";

import CardGrid from "../CardGrid";
import ListSection from "../ListSection";

const loadRequests = (page: number, size: number) =>
  getReceivedRequests({ page, size });
const requestKey = ({ id }: IFriendRequest) => id;

interface ReceivedRequestsProps {
  /** Shows only the first ones, without "show more". */
  limit?: number;
  extra?: ReactNode;
}

function ReceivedRequests({ limit, extra }: ReceivedRequestsProps) {
  const list = usePagedList({
    load: loadRequests,
    keyOf: requestKey,
    size: limit,
  });
  const { reload, remove, prepend } = list;
  const [busyId, setBusyId] = useState<number | null>(null);

  useSocialEvent(
    ["FRIEND_REQUEST_RECEIVED", "FRIEND_REQUEST_CANCELED"],
    (event) => {
      if (event.type === "FRIEND_REQUEST_RECEIVED") {
        prepend(event.data.request);
      } else {
        remove(({ id }) => id === event.data.requestId);
      }
    },
  );
  useReconnect(reload);

  // Also answered from elsewhere on the page
  useRelationshipChange(({ userId, status }) => {
    if (status !== "REQUEST_RECEIVED") remove(({ user }) => user.id === userId);
  });

  const answer = async (
    { id, user }: IFriendRequest,
    accept: boolean,
  ) => {
    setBusyId(id);
    try {
      const relationship = accept
        ? await acceptFriendRequest(id)
        : await declineFriendRequest(id).then(() => getRelationship(user.id));
      notifyRelationshipChange(relationship);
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

  const items = limit ? list.items.slice(0, limit) : list.items;

  return (
    <ListSection
      title="Lời mời kết bạn"
      extra={list.items.length > 0 && extra}
      isEmpty={!items.length}
      emptyText="Khi có người gửi lời mời, bạn sẽ thấy ở đây"
      loading={list.loading}
      failed={list.failed}
      onRetry={reload}
      hasMore={!limit && list.hasMore}
      onLoadMore={list.loadMore}
    >
      <CardGrid>
        {items.map((request) => (
          <UserCard
            key={request.id}
            user={request.user}
            mutualFriendCount={request.mutualFriendCount}
            actions={
              <>
                <Button
                  type="primary"
                  disabled={busyId === request.id}
                  onClick={() => answer(request, true)}
                >
                  Xác nhận
                </Button>
                <Button
                  disabled={busyId === request.id}
                  onClick={() => answer(request, false)}
                >
                  Xoá
                </Button>
              </>
            }
          />
        ))}
      </CardGrid>
    </ListSection>
  );
}

export default ReceivedRequests;
