import { useCallback, useState } from "react";

const STORAGE_KEY = "edumeet-layout";

export const MIN_TILES = 6;
export const MAX_TILES = 49;

export type LayoutMode = "AUTO" | "TILED" | "SPOTLIGHT" | "SIDEBAR";

export interface LayoutPrefs {
  mode: LayoutMode;
  /** Tiles on one page of the TILED mode. */
  maxTiles: number;
  hideWithoutVideo: boolean;
  showSelf: boolean;
}

const DEFAULT_PREFS: LayoutPrefs = {
  mode: "AUTO",
  maxTiles: 16,
  hideWithoutVideo: false,
  showSelf: true,
};

const readPrefs = (): LayoutPrefs => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return { ...DEFAULT_PREFS, ...saved };
  } catch {
    return DEFAULT_PREFS;
  }
};

/** Layout of the room, remembered in this browser. */
export function useLayoutPrefs() {
  const [prefs, setPrefs] = useState(readPrefs);

  const updatePrefs = useCallback((changes: Partial<LayoutPrefs>) => {
    setPrefs((old) => {
      const next = { ...old, ...changes };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { prefs, updatePrefs };
}
