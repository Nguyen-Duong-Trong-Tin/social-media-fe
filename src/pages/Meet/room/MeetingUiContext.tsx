import { createContext, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import type {
  IBreakoutTarget,
  IMeetingDetail,
  IMeetingJoin,
} from "@/interfaces/meeting.interface";

import type { DeviceChoices } from "../hooks/useDeviceChoices";
import { isGuestIdentity } from "../utils/roomMetadata";
import { useLayoutPrefs } from "./hooks/useLayoutPrefs";
import type { LayoutPrefs } from "./hooks/useLayoutPrefs";

export type PanelName =
  | "details"
  | "people"
  | "chat"
  | "activities"
  | "host"
  | "recording"
  | "effects"
  | "captions"
  | "notes"
  | "polls"
  | "questions"
  | "breakouts";
export type DialogName = "layout" | "settings" | "shortcuts" | "invite";

interface MeetingUiValue {
  code: string;
  /** As it was when the user entered; the live settings are in useMeetingRoomState. */
  meeting: IMeetingDetail;
  join: IMeetingJoin;
  /** The breakout room this is, or null in the main room. */
  breakout: IBreakoutTarget | null;
  /** I have no account: requests to the backend would fail. */
  isGuest: boolean;
  choices: DeviceChoices;
  /** Only one panel is open at a time. */
  panel: PanelName | null;
  setPanel: (panel: PanelName | null) => void;
  togglePanel: (panel: PanelName) => void;
  dialog: DialogName | null;
  setDialog: (dialog: DialogName | null) => void;
  /** Id of the pinned tile, see getTileId. */
  pinnedId: string | null;
  togglePin: (tileId: string) => void;
  layout: LayoutPrefs;
  updateLayout: (changes: Partial<LayoutPrefs>) => void;
}

const MeetingUiContext = createContext<MeetingUiValue | undefined>(undefined);

interface MeetingUiProviderProps {
  meeting: IMeetingDetail;
  join: IMeetingJoin;
  breakout: IBreakoutTarget | null;
  choices: DeviceChoices;
  children: ReactNode;
}

/** What the user has open or chosen in the room. Nothing here is shared with others. */
export function MeetingUiProvider({
  meeting,
  join,
  breakout,
  choices,
  children,
}: MeetingUiProviderProps) {
  const [panel, setPanel] = useState<PanelName | null>(null);
  const [dialog, setDialog] = useState<DialogName | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const { prefs: layout, updatePrefs: updateLayout } = useLayoutPrefs();

  const value = useMemo(
    () => ({
      code: meeting.code,
      meeting,
      join,
      breakout,
      isGuest: isGuestIdentity(join.identity),
      choices,
      panel,
      setPanel,
      togglePanel: (name: PanelName) =>
        setPanel((current) => (current === name ? null : name)),
      dialog,
      setDialog,
      pinnedId,
      togglePin: (tileId: string) =>
        setPinnedId((current) => (current === tileId ? null : tileId)),
      layout,
      updateLayout,
    }),
    [
      meeting,
      join,
      breakout,
      choices,
      panel,
      dialog,
      pinnedId,
      layout,
      updateLayout,
    ],
  );

  return (
    <MeetingUiContext.Provider value={value}>
      {children}
    </MeetingUiContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useMeetingUi = () => {
  const context = useContext(MeetingUiContext);
  if (!context) {
    throw new Error("useMeetingUi must be used within MeetingUiProvider");
  }
  return context;
};
