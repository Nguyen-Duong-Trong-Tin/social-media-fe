import { useCallback, useEffect, useRef, useState } from "react";

import type { IPage } from "@/interfaces/meeting.interface";

interface PagedListOptions<T> {
  /** Must keep its identity: a new function starts the list over. */
  load: (page: number, size: number) => Promise<IPage<T>>;
  /** Must keep its identity. */
  keyOf: (item: T) => number;
  size?: number;
}

/** A list with a "show more" button, whose items can also come and go one by one. */
export function usePagedList<T>({
  load,
  keyOf,
  size = 20,
}: PagedListOptions<T>) {
  const [items, setItems] = useState<T[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // Answers of an older search must not replace newer ones
  const latestRequest = useRef<object | null>(null);

  const fetchPage = useCallback(
    async (page: number, startOver: boolean) => {
      const request = {};
      latestRequest.current = request;
      setLoading(true);
      try {
        const result = await load(page, size);
        if (request !== latestRequest.current) return;
        setItems((current) => {
          if (startOver) return result.items;
          const known = new Set(current.map(keyOf));
          return [
            ...current,
            ...result.items.filter((item) => !known.has(keyOf(item))),
          ];
        });
        setHasMore(page + 1 < result.totalPages);
        setFailed(false);
      } catch {
        if (request === latestRequest.current) setFailed(true);
      } finally {
        if (request === latestRequest.current) setLoading(false);
      }
    },
    [load, keyOf, size],
  );

  const reload = useCallback(() => fetchPage(0, true), [fetchPage]);

  useEffect(() => {
    reload();
    return () => {
      latestRequest.current = null;
    };
  }, [reload]);

  // Counted from what is left: removed items moved the next ones to earlier pages
  const loadMore = useCallback(
    () => fetchPage(Math.floor(items.length / size), false),
    [fetchPage, items.length, size],
  );

  useEffect(() => {
    if (!items.length && hasMore && !loading && !failed) loadMore();
  }, [items.length, hasMore, loading, failed, loadMore]);

  const remove = useCallback(
    (isRemoved: (item: T) => boolean) =>
      setItems((current) => current.filter((item) => !isRemoved(item))),
    [],
  );

  const prepend = useCallback(
    (item: T) =>
      setItems((current) => [
        item,
        ...current.filter((other) => keyOf(other) !== keyOf(item)),
      ]),
    [keyOf],
  );

  return { items, hasMore, loading, failed, reload, loadMore, remove, prepend };
}
