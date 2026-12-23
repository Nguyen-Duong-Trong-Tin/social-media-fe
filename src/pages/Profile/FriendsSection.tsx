import { Button, Empty, Spin } from "antd";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { IFriend, IUserProfile } from "@/interfaces/friend.interface";
import UserAvatar from "@/pages/Meet/components/UserAvatar";
import { getFriends } from "@/services/friendApi";

import FriendListModal from "./FriendListModal";
import type { FriendListKind } from "./FriendListModal";

const PREVIEW_SIZE = 9;

/** The first friends of the user, and the way to all of them. */
function FriendsSection({ profile }: { profile: IUserProfile }) {
  const { id, friendCount, mutualFriendCount, relationship } = profile;
  const [friends, setFriends] = useState<IFriend[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [listKind, setListKind] = useState<FriendListKind | null>(null);

  // The number changes when someone is added or removed
  useEffect(() => {
    let ignore = false;
    getFriends({ userId: id, size: PREVIEW_SIZE })
      .then(({ items }) => {
        if (ignore) return;
        setFriends(items);
        setFailed(false);
      })
      .catch(() => {
        if (!ignore) setFailed(true);
      });
    return () => {
      ignore = true;
    };
  }, [id, friendCount]);

  return (
    <Card className="profile-card">
      <CardHeader>
        <CardTitle>Bạn bè</CardTitle>
        <div className="flex flex-wrap gap-x-4 text-sm text-gray-500">
          <span>{friendCount} người bạn</span>
          {relationship.status !== "SELF" && mutualFriendCount > 0 && (
            <Button
              type="link"
              size="small"
              className="p-0!"
              onClick={() => setListKind("mutual")}
            >
              {mutualFriendCount} bạn chung
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {failed ? (
          <div className="text-gray-500">Không tải được danh sách bạn bè.</div>
        ) : !friends ? (
          <Spin className="w-full py-6" />
        ) : friends.length === 0 ? (
          <Empty description="Chưa có bạn bè nào" />
        ) : (
          <>
            <ul className="m-0 grid list-none grid-cols-3 gap-3 p-0">
              {friends.map(({ user }) => (
                <li key={user.id} className="min-w-0">
                  <Link
                    to={`/profile/${user.slug}`}
                    className="flex flex-col items-center gap-2 rounded-lg p-2 text-gray-900! hover:bg-gray-100!"
                  >
                    <UserAvatar
                      userId={user.id}
                      name={user.fullName}
                      avatar={user.avatar}
                      size={72}
                    />
                    <span className="w-full truncate text-center text-sm font-medium">
                      {user.fullName}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Button
              type="link"
              className="mt-2 p-0!"
              onClick={() => setListKind("all")}
            >
              Xem tất cả bạn bè
            </Button>
          </>
        )}
      </CardContent>

      <FriendListModal
        userId={id}
        kind={listKind}
        onClose={() => setListKind(null)}
      />
    </Card>
  );
}

export default FriendsSection;
