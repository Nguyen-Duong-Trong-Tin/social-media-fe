import { useState } from "react";

import { copyJoinUrl } from "../utils/copyJoinUrl";
import ControlBar from "./ControlBar";
import { useHostActionToasts, useMediaControls } from "./hooks/useMediaControls";
import { useShortcuts } from "./hooks/useShortcuts";
import { useReceiveQualityLimit } from "./hooks/useVideoQuality";
import RoomLayout from "./layouts/RoomLayout";
import { useMeetingUi } from "./MeetingUiContext";
import LayoutDialog from "./overlays/LayoutDialog";
import MeetingReadyCard from "./overlays/MeetingReadyCard";
import RoomBanners from "./overlays/RoomBanners";
import SettingsDialog from "./overlays/SettingsDialog";
import ShortcutsDialog from "./overlays/ShortcutsDialog";
import SidePanel from "./panels/SidePanel";

/** Everything on the screen during the call. */
function RoomStage({ isInstant }: { isInstant: boolean }) {
  const { code } = useMeetingUi();
  const controls = useMediaControls();
  const [showReady, setShowReady] = useState(isInstant);

  useHostActionToasts(controls);
  useReceiveQualityLimit();
  useShortcuts([
    { code: "KeyD", action: controls.toggleMic },
    { code: "KeyE", action: controls.toggleCamera },
  ]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#202124] text-[#e8eaed]">
      <div className="flex min-h-0 flex-1 gap-4 px-4 pt-4">
        <main className="relative min-w-0 flex-1">
          <RoomBanners controls={controls} />
          <RoomLayout />
        </main>
        <SidePanel />
      </div>
      <ControlBar controls={controls} />

      {showReady && (
        <MeetingReadyCard
          code={code}
          onAddPeople={() => copyJoinUrl(code)}
          onClose={() => setShowReady(false)}
        />
      )}
      <LayoutDialog />
      <SettingsDialog />
      <ShortcutsDialog />
    </div>
  );
}

export default RoomStage;
