import { useEffect, useRef } from "react";

export const MOD_KEY = /Mac|iPhone|iPad/.test(navigator.platform)
  ? "⌘"
  : "Ctrl";

export interface Shortcut {
  /** KeyboardEvent.code, which does not depend on the keyboard layout. */
  code: string;
  alt?: boolean;
  action: () => void;
}

/** Runs an action on Ctrl/⌘ (+ Alt) + key while the room is open. */
export function useShortcuts(shortcuts: Shortcut[]) {
  const latest = useRef(shortcuts);

  useEffect(() => {
    latest.current = shortcuts;
  });

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;

      const shortcut = latest.current.find(
        ({ code, alt = false }) => code === event.code && alt === event.altKey,
      );
      if (!shortcut) return;

      event.preventDefault();
      if (!event.repeat) shortcut.action();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
}
