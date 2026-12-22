import { useState } from "react";

import InviteModal from "../components/InviteModal";
import ControlBar from "./ControlBar";
import { useHand } from "./hooks/useHand";
import {
  useHostActionToasts,
  useMediaControls,
} from "./hooks/useMediaControls";
import { useMyMeetingRole } from "./hooks/useMyMeetingRole";
import { useRoomSounds } from "./hooks/useRoomSounds";
import { useShortcuts } from "./hooks/useShortcuts";
import { useReceiveQualityLimit } from "./hooks/useVideoQuality";
import RoomLayout from "./layouts/RoomLayout";
import { useMeetingUi } from "./MeetingUiContext";
import CaptionsOverlay from "./overlays/CaptionsOverlay";
import ChatPreview from "./overlays/ChatPreview";
import JoinRequestNotice from "./overlays/JoinRequestNotice";
import LayoutDialog from "./overlays/LayoutDialog";
import MeetingReadyCard from "./overlays/MeetingReadyCard";
import { FlyingReactions, ReactionBar } from "./overlays/Reactions";
import RoomBanners from "./overlays/RoomBanners";
import SettingsDialog from "./overlays/SettingsDialog";
import ShortcutsDialog from "./overlays/ShortcutsDialog";
import StatusBadges from "./overlays/StatusBadges";
import SidePanel from "./panels/SidePanel";

/** Everything on the screen during the call. */
function RoomStage({ isInstant }: { isInstant: boolean }) {
  const { code, breakout, dialog, setDialog } = useMeetingUi();
  const { canModerate } = useMyMeetingRole();
  const { toggleHand } = useHand();
  const controls = useMediaControls();
  const [showReady, setShowReady] = useState(isInstant);

  useHostActionToasts(controls);
  useReceiveQualityLimit();
  useRoomSounds();
  useShortcuts([
    { code: "KeyD", action: controls.toggleMic },
    { code: "KeyE", action: controls.toggleCamera },
    // Hands are raised in the main room only
    ...(breakout ? [] : [{ code: "KeyH", alt: true, action: toggleHand }]),
  ]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#202124] text-[#e8eaed]">
      <div className="flex min-h-0 flex-1 gap-4 px-4 pt-4">
        <main className="relative min-w-0 flex-1">
          <StatusBadges />
          <RoomBanners controls={controls} />
          <RoomLayout />
          <CaptionsOverlay />
          <FlyingReactions />
        </main>
        <SidePanel />
      </div>
      <ReactionBar />
      <ControlBar controls={controls} />

      {showReady && (
        <MeetingReadyCard
          code={code}
          onAddPeople={() => setDialog("invite")}
          onClose={() => setShowReady(false)}
        />
      )}
      <JoinRequestNotice />
      <ChatPreview />
      <InviteModal
        open={dialog === "invite"}
        code={code}
        canInvite={canModerate}
        onClose={() => setDialog(null)}
      />
      <LayoutDialog />
      <SettingsDialog />
      <ShortcutsDialog />
    </div>
  );
}

export default RoomStage;
