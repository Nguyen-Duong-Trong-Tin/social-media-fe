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
export const colorOf = (userId: number) =>
  COLORS[Math.abs(userId) % COLORS.length];

/** Vietnamese names end with the given name, so its initial is the useful one. */
export const initialOf = (name: string) =>
  (name.trim().split(/\s+/).pop()?.charAt(0) || "?").toUpperCase();
