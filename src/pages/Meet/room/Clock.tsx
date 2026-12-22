import dayjs from "dayjs";
import { useEffect, useState } from "react";

function Clock() {
  const [time, setTime] = useState(() => dayjs().format("HH:mm"));

  useEffect(() => {
    const interval = window.setInterval(
      () => setTime(dayjs().format("HH:mm")),
      1000,
    );
    return () => window.clearInterval(interval);
  }, []);

  return <time>{time}</time>;
}

export default Clock;
