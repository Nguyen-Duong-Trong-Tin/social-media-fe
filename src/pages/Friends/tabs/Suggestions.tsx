import { Button } from "antd";
import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { toast } from "react-toastify";

import FriendshipButton from "@/components/FriendshipButton";
import UserCard from "@/components/UserCard";
import { getFriendErrorMessage } from "@/helpers/friendError";
import type {
  IFriendSuggestion,
  IRelationship,
} from "@/interfaces/friend.interface";
import { dismissSuggestion, getSuggestions } from "@/services/friendApi";

import CardGrid from "../CardGrid";
import ListSection from "../ListSection";

interface SuggestionItem extends IFriendSuggestion {
  relationship: IRelationship;
}

const toItem = (suggestion: IFriendSuggestion): SuggestionItem => ({
  ...suggestion,
  relationship: {
    userId: suggestion.user.id,
    // Friends, pending requests and blocked people are never suggested
    status: "NONE",
    requestId: null,
    mutualFriendCount: suggestion.mutualFriendCount,
    friendCount: 0,
  },
});

const noteOf = ({ commonGroupCount }: IFriendSuggestion) =>
  commonGroupCount > 0 ? `${commonGroupCount} nhóm chung` : "Thành viên mới";

interface SuggestionsProps {
  limit: number;
  extra?: ReactNode;
}

function Suggestions({ limit, extra }: SuggestionsProps) {
  const [items, setItems] = useState<SuggestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      setItems((await getSuggestions(limit)).map(toItem));
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = (userId: number) =>
    setItems((current) => current.filter(({ user }) => user.id !== userId));

  const handleDismiss = async (item: SuggestionItem) => {
    remove(item.user.id);
    try {
      await dismissSuggestion(item.user.id);
    } catch (error) {
      setItems((current) => [item, ...current]);
      toast.error(getFriendErrorMessage(error));
    }
  };

  return (
    <ListSection
      title="Những người bạn có thể biết"
      extra={items.length > 0 && extra}
      isEmpty={!items.length}
      emptyText="Chưa có gợi ý nào. Hãy tham gia nhóm hoặc kết bạn thêm để có gợi ý"
      loading={loading}
      failed={failed}
      onRetry={load}
    >
      <CardGrid>
        {items.map((item) => (
          <UserCard
            key={item.user.id}
            user={item.user}
            mutualFriendCount={item.mutualFriendCount}
            mutualFriends={item.mutualFriendsPreview}
            note={noteOf(item)}
            actions={
              <>
                <FriendshipButton
                  userId={item.user.id}
                  name={item.user.fullName}
                  avatar={item.user.avatar}
                  relationship={item.relationship}
                  onChange={({ status }) => {
                    if (status === "BLOCKED") remove(item.user.id);
                  }}
                />
                <Button onClick={() => handleDismiss(item)}>Gỡ</Button>
              </>
            }
          />
        ))}
      </CardGrid>
    </ListSection>
  );
}

export default Suggestions;
