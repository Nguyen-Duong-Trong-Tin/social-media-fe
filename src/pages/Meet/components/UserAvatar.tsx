import { useState } from "react";

import { colorOf, initialOf } from "@/helpers/avatar";

interface UserAvatarProps {
  userId: number;
  name: string;
  avatar?: string | null;
  /** Pixels, or "100%" to fill the parent. */
  size?: number | "100%";
  className?: string;
}

function UserAvatar({
  userId,
  name,
  avatar,
  size = 32,
  className = "",
}: UserAvatarProps) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const style = { width: size, height: size };

  if (avatar && avatar !== brokenUrl) {
    return (
      <img
        src={avatar}
        alt={name}
        title={name}
        referrerPolicy="no-referrer"
        onError={() => setBrokenUrl(avatar)}
        style={style}
        className={`shrink-0 rounded-full object-cover ${className}`}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      style={{
        ...style,
        backgroundColor: colorOf(userId),
        fontSize: size === "100%" ? "2rem" : size * 0.45,
      }}
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full font-medium leading-none text-white ${className}`}
    >
      {initialOf(name)}
    </span>
  );
}

export default UserAvatar;
