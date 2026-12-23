import { useEffect, useRef } from "react";

import type { IRelationship } from "@/interfaces/friend.interface";

type Handler = (relationship: IRelationship) => void;

const handlers = new Set<Handler>();

/** Call it after changing a relationship in this tab: the backend only tells the other person. */
export const notifyRelationshipChange = (relationship: IRelationship) =>
  handlers.forEach((handler) => handler(relationship));

/** Runs when the current user changed a relationship anywhere on the page. */
export function useRelationshipChange(handler: Handler) {
  const latest = useRef(handler);

  useEffect(() => {
    latest.current = handler;
  });

  useEffect(() => {
    const listener: Handler = (relationship) => latest.current(relationship);
    handlers.add(listener);
    return () => {
      handlers.delete(listener);
    };
  }, []);
}
