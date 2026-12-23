import { useEffect, useRef } from "react";

import type {
  SocialEvent,
  SocialEventType,
} from "@/interfaces/realtime.interface";
import { onSocialEvent } from "@/services/realtime";

/** Listens to friend events of the given types while the component is mounted. */
export function useSocialEvent<T extends SocialEventType>(
  types: T | T[],
  handler: (event: SocialEvent<T>) => void,
) {
  const latest = useRef({ types, handler });

  useEffect(() => {
    latest.current = { types, handler };
  });

  useEffect(
    () =>
      onSocialEvent((event) => {
        const { types, handler } = latest.current;
        const wanted: SocialEventType[] = Array.isArray(types)
          ? types
          : [types];
        if (wanted.includes(event.type)) {
          handler(event as SocialEvent<T>);
        }
      }),
    [],
  );
}
