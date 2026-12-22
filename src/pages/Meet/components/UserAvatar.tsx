import { useState } from "react";

const COLORS = [
  "#1a73e8",
  "#d93025",
  "#188038",
  "#e37400",
  "#9334e6",
  "#007b83",
  "#c5221f",
  "#5f6368",
];

/** A person keeps the same color everywhere. */
const colorOf = (userId: number) => COLORS[Math.abs(userId) % COLORS.length];

/** Vietnamese names end with the given name, so its initial is the useful one. */
const initialOf = (name: string) =>
  (name.trim().split(/\s+/).pop()?.charAt(0) || "?").toUpperCase();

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
