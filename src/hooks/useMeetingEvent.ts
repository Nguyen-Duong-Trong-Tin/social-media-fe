import { useEffect, useRef } from "react";

import type {
  MeetingEvent,
  MeetingEventType,
} from "@/interfaces/realtime.interface";
import { onMeetingEvent } from "@/services/realtime";

/** Listens to realtime events of the given types while the component is mounted. */
export function useMeetingEvent<T extends MeetingEventType>(
  types: T | T[],
  handler: (event: MeetingEvent<T>) => void,
) {
  const latest = useRef({ types, handler });

  useEffect(() => {
    latest.current = { types, handler };
  });

  useEffect(
    () =>
      onMeetingEvent((event) => {
        const { types, handler } = latest.current;
        const wanted: MeetingEventType[] = Array.isArray(types)
          ? types
          : [types];
        if (wanted.includes(event.type)) {
          handler(event as MeetingEvent<T>);
        }
      }),
    [],
  );
}
