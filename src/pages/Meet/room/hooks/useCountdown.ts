import { useEffect, useState } from "react";

/** Whole seconds left until the given epoch milliseconds, never below 0. */
export function useCountdown(until: number | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (until === null) return;

    const tick = () => setNow(Date.now());
    tick();
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [until]);

  return until === null ? null : Math.max(0, Math.ceil((until - now) / 1000));
}
