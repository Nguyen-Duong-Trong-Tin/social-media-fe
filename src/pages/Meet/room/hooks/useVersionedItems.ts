import { useCallback, useRef, useState } from "react";

interface Versioned {
  id: number;
  version: number;
}

/**
 * Items that arrive in answers and in messages to the room, in any order. An
 * older state never replaces a newer one, and what was deleted stays deleted.
 *
 * @param keepMine puts what only answers tell (such as my vote) into another
 * state of the same item
 */
export function useVersionedItems<T extends Versioned>(
  keepMine: (item: T, mine: T) => T,
) {
  const [items, setItems] = useState<T[]>([]);
  const versions = useRef(new Map<number, number>());

  /** Returns the ones never seen before. */
  const merge = useCallback(
    (incoming: T[], isAnswer: boolean) => {
      const known = new Map(versions.current);
      incoming.forEach(({ id, version }) =>
        versions.current.set(id, Math.max(version, known.get(id) ?? 0)),
      );
      setItems((old) => {
        const next = new Map(old.map((item) => [item.id, item]));
        for (const item of incoming) {
          const current = next.get(item.id);
          const knownVersion = known.get(item.id) ?? 0;
          if (!current) {
            if (item.version > knownVersion) next.set(item.id, item);
          } else if (isAnswer) {
            next.set(
              item.id,
              item.version >= current.version ? item : keepMine(current, item),
            );
          } else if (item.version > current.version) {
            next.set(item.id, keepMine(item, current));
          }
        }
        return [...next.values()].sort((a, b) => a.id - b.id);
      });
      return incoming.filter(({ id }) => !known.has(id));
    },
    [keepMine],
  );

  /** With a version, a later state brings the item back. */
  const drop = useCallback((id: number, version = Infinity) => {
    if (version < (versions.current.get(id) ?? 0)) return;
    versions.current.set(id, version);
    setItems((old) => old.filter((item) => item.id !== id));
  }, []);

  /** Loads all items, and drops those that are gone. */
  const load = useCallback(
    async (request: () => Promise<T[]>) => {
      const before = new Map(versions.current);
      const loaded = await request();
      const loadedIds = new Set(loaded.map(({ id }) => id));
      before.forEach((version, id) => {
        if (!loadedIds.has(id) && versions.current.get(id) === version) {
          setItems((old) => old.filter((item) => item.id !== id));
        }
      });
      return merge(loaded, true);
    },
    [merge],
  );

  return { items, merge, drop, load };
}
