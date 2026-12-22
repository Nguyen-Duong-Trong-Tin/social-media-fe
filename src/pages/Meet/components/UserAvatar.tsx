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

const colorOf = (name: string) => {
  let hash = 0;
  for (const char of name) {
    hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  }
  return COLORS[hash % COLORS.length];
};

/** Vietnamese names end with the given name, so its initial is the useful one. */
const initialOf = (name: string) =>
  (name.trim().split(/\s+/).pop()?.charAt(0) || "?").toUpperCase();

interface UserAvatarProps {
  name: string;
  avatar?: string | null;
  size?: number;
  className?: string;
}

function UserAvatar({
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
      style={{ ...style, backgroundColor: colorOf(name), fontSize: size * 0.45 }}
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full font-medium leading-none text-white ${className}`}
    >
      {initialOf(name)}
    </span>
  );
}

export default UserAvatar;
