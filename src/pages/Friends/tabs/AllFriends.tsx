import { MessageOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Input, Tooltip } from "antd";
import { useCallback, useEffect, useState } from "react";

import FriendshipButton from "@/components/FriendshipButton";
import UserCard from "@/components/UserCard";
import { usePagedList } from "@/hooks/usePagedList";
import { useReconnect } from "@/hooks/useReconnect";
import { useSocialEvent } from "@/hooks/useSocialEvent";
import type { IFriend, IRelationship } from "@/interfaces/friend.interface";
import { getFriends } from "@/services/friendApi";

import CardGrid from "../CardGrid";
import ListSection from "../ListSection";

const SEARCH_DELAY_MS = 300;

interface FriendItem extends IFriend {
  relationship: IRelationship;
}

const toItem = (friend: IFriend): FriendItem => ({
  ...friend,
  relationship: {
    userId: friend.user.id,
    status: "FRIENDS",
    requestId: null,
    mutualFriendCount: friend.mutualFriendCount,
    friendCount: 0,
  },
});

const friendKey = ({ user }: FriendItem) => user.id;

function AllFriends() {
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
      const result = await getFriends({ keyword, page, size });
      return { ...result, items: result.items.map(toItem) };
    },
    [keyword],
  );
  const { items, hasMore, loading, failed, reload, loadMore, remove } =
    usePagedList({ load, keyOf: friendKey });

  useSocialEvent("FRIEND_REQUEST_ACCEPTED", reload);
  useReconnect(reload);

  return (
    <ListSection
      title="Tất cả bạn bè"
      extra={
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Tìm bạn bè"
          aria-label="Tìm bạn bè"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          className="max-w-64"
        />
      }
      isEmpty={!items.length}
      emptyText={
        keyword
          ? `Không có bạn bè nào tên "${keyword}"`
          : "Bạn chưa có bạn bè nào. Hãy xem mục Gợi ý để tìm người quen"
      }
      loading={loading}
      failed={failed}
      onRetry={reload}
      hasMore={hasMore}
      onLoadMore={loadMore}
    >
      <CardGrid>
        {items.map(({ user, mutualFriendCount, relationship }) => (
          <UserCard
            key={user.id}
            user={user}
            mutualFriendCount={mutualFriendCount}
            actions={
              <>
                <FriendshipButton
                  userId={user.id}
                  name={user.fullName}
                  avatar={user.avatar}
                  relationship={relationship}
                  onChange={({ status }) => {
                    if (status !== "FRIENDS") {
                      remove((friend) => friend.user.id === user.id);
                    }
                  }}
                />
                <Tooltip title="Sắp có">
                  <Button disabled icon={<MessageOutlined />}>
                    Nhắn tin
                  </Button>
                </Tooltip>
              </>
            }
          />
        ))}
      </CardGrid>
    </ListSection>
  );
}

export default AllFriends;
