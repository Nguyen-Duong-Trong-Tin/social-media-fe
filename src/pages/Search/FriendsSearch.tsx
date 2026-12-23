import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import FriendshipButton from "@/components/FriendshipButton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { IRelationship } from "@/interfaces/friend.interface";
import type { IUserBrief } from "@/interfaces/meeting.interface";
import UserAvatar from "@/pages/Meet/components/UserAvatar";
import { getRelationships } from "@/services/friendApi";
import { searchUsers } from "@/services/userApi";

const MIN_LENGTH = 2;
const MAX_RESULTS = 20;

interface FoundUser {
  user: IUserBrief;
  relationship: IRelationship;
}

const findPeople = async (query: string): Promise<FoundUser[]> => {
  const users = await searchUsers(query, MAX_RESULTS);
  if (!users.length) return [];
  const relationships = await getRelationships(users.map(({ id }) => id));
  const byUserId = new Map(relationships.map((item) => [item.userId, item]));
  return users.flatMap((user) => {
    const relationship = byUserId.get(user.id);
    return relationship ? [{ user, relationship }] : [];
  });
};

interface FriendsSearchProps {
  query: string;
}

function FriendsSearch({ query }: FriendsSearchProps) {
  const [people, setPeople] = useState<FoundUser[]>([]);
  const [status, setStatus] = useState<"loading" | "done" | "failed">("done");

  const keyword = query.trim();
  const isTooShort = keyword.length < MIN_LENGTH;

  useEffect(() => {
    setPeople([]);
    if (isTooShort) {
      setStatus("done");
      return;
    }

    let ignore = false;
    setStatus("loading");
    findPeople(keyword)
      .then((found) => {
        if (ignore) return;
        setPeople(found);
        setStatus("done");
      })
      .catch(() => {
        if (!ignore) setStatus("failed");
      });
    return () => {
      ignore = true;
    };
  }, [keyword, isTooShort]);

  const message = isTooShort
    ? `Nhập ít nhất ${MIN_LENGTH} ký tự để tìm người.`
    : status === "loading"
      ? "Đang tìm…"
      : status === "failed"
        ? "Không tìm được. Hãy thử lại."
        : people.length
          ? ""
          : "Không tìm thấy ai.";

  const showRelationship = (relationship: IRelationship) =>
    setPeople((current) =>
      current.map((item) =>
        item.user.id === relationship.userId ? { ...item, relationship } : item,
      ),
    );

  return (
    <Card className="search-card">
      <CardHeader>
        <CardTitle>Mọi người</CardTitle>
        <CardDescription>Tìm theo tên hoặc email đầy đủ</CardDescription>
      </CardHeader>
      <CardContent>
        {message && <div className="text-gray-500">{message}</div>}

        <ul
          aria-label="Người tìm thấy"
          className="m-0 flex list-none flex-col gap-3 p-0"
        >
          {people.map(({ user, relationship }) => (
            <li
              key={user.id}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 p-3"
            >
              <UserAvatar
                userId={user.id}
                name={user.fullName}
                avatar={user.avatar}
                size={52}
              />
              <div className="min-w-32 flex-1">
                <Link
                  to={`/profile/${user.slug}`}
                  className="block truncate font-semibold hover:underline!"
                >
                  {user.fullName}
                </Link>
                {relationship.mutualFriendCount > 0 && (
                  <span className="text-sm text-gray-500">
                    {relationship.mutualFriendCount} bạn chung
                  </span>
                )}
              </div>
              <FriendshipButton
                userId={user.id}
                name={user.fullName}
                avatar={user.avatar}
                relationship={relationship}
                onChange={showRelationship}
              />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export default FriendsSearch;
