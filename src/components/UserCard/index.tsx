import { useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import { colorOf, initialOf } from "@/helpers/avatar";
import type { IUserBrief } from "@/interfaces/meeting.interface";
import UserAvatar from "@/pages/Meet/components/UserAvatar";

interface UserCardProps {
  user: IUserBrief;
  mutualFriendCount?: number;
  /** The first 3 are shown. */
  mutualFriends?: IUserBrief[];
  /** Shown when there are no mutual friends. */
  note?: string;
  actions?: ReactNode;
}

function UserCard({
  user,
  mutualFriendCount = 0,
  mutualFriends = [],
  note,
  actions,
}: UserCardProps) {
  const { id, fullName, slug, avatar } = user;
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const profilePath = `/profile/${slug}`;

  return (
    <article
      aria-label={fullName}
      className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm"
    >
      {/* The name below is the link for keyboards and screen readers */}
      <Link to={profilePath} tabIndex={-1} aria-hidden="true">
        {avatar && avatar !== brokenUrl ? (
          <img
            src={avatar}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setBrokenUrl(avatar)}
            className="aspect-square w-full object-cover"
          />
        ) : (
          <div
            style={{ backgroundColor: colorOf(id) }}
            className="flex aspect-square w-full items-center justify-center text-6xl font-medium text-white select-none"
          >
            {initialOf(fullName)}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <Link
          to={profilePath}
          title={fullName}
          className="truncate font-semibold text-gray-900 hover:underline!"
        >
          {fullName}
        </Link>
        <div className="flex h-5 items-center gap-1.5 text-sm text-gray-500">
          {mutualFriendCount > 0 ? (
            <>
              {mutualFriends.length > 0 && (
                <span className="flex shrink-0 -space-x-1.5">
                  {mutualFriends.slice(0, 3).map((friend) => (
                    <UserAvatar
                      key={friend.id}
                      userId={friend.id}
                      name={friend.fullName}
                      avatar={friend.avatar}
                      size={20}
                      className="ring-2 ring-white"
                    />
                  ))}
                </span>
              )}
              <span className="truncate">{mutualFriendCount} bạn chung</span>
            </>
          ) : (
            <span className="truncate">{note}</span>
          )}
        </div>
        {actions && <div className="mt-auto flex flex-col gap-2">{actions}</div>}
      </div>
    </article>
  );
}

export default UserCard;
