/** "1 giờ 5 phút", "12 phút", "40 giây". */
export const formatDuration = (seconds: number) => {
  if (seconds < 60) return `${Math.max(0, Math.round(seconds))} giây`;

  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return [hours && `${hours} giờ`, minutes && `${minutes} phút`]
    .filter(Boolean)
    .join(" ");
};
