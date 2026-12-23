import { useEffect, useRef } from "react";

import { onRealtimeConnection } from "@/services/realtime";

/** Runs when the realtime connection is back: events sent in the meantime were lost. */
export function useReconnect(handler: () => void) {
  const latest = useRef(handler);

  useEffect(() => {
    latest.current = handler;
  });

  useEffect(() => {
    let wasLost = false;
    return onRealtimeConnection((connected) => {
      if (connected && wasLost) latest.current();
      wasLost = !connected;
    });
  }, []);
}
