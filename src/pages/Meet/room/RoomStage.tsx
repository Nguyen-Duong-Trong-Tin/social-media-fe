import { useRoomContext } from "@livekit/components-react";
import { useState } from "react";
import { toast } from "react-toastify";

import type { ICallee } from "@/interfaces/meeting.interface";
import { ringUsers } from "@/services/meetingApi";

import InviteModal from "../components/InviteModal";
import { getMeetingErrorMessage } from "../utils/meetingError";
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
import OutgoingCall from "./overlays/OutgoingCall";
import RoomBanners from "./overlays/RoomBanners";
import SettingsDialog from "./overlays/SettingsDialog";
import ShortcutsDialog from "./overlays/ShortcutsDialog";
import StatusBadges from "./overlays/StatusBadges";
import SidePanel from "./panels/SidePanel";

interface RoomStageProps {
  isInstant: boolean;
  /** People to call as soon as the room opens. */
  callees: ICallee[];
}

/** Everything on the screen during the call. */
function RoomStage({ isInstant, callees }: RoomStageProps) {
  const room = useRoomContext();
  const { code, breakout, isGuest, dialog, setDialog } = useMeetingUi();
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
    // Hands are raised in the main room only, with an account
    ...(breakout || isGuest
      ? []
      : [{ code: "KeyH", alt: true, action: toggleHand }]),
  ]);

  const handleCall = async ({ id, fullName }: ICallee) => {
    if (room.getParticipantByIdentity(`user-${id}`)) {
      toast.info(`${fullName} đang ở trong cuộc họp`);
      return;
    }
    try {
      await ringUsers(code, [id]);
      toast.info(`Đang gọi ${fullName}…`, { toastId: `ring-${id}` });
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không gọi được"));
    }
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#202124] text-[#e8eaed]">
      <div className="flex min-h-0 flex-1 gap-4 px-4 pt-4">
        <main className="relative min-w-0 flex-1">
          <StatusBadges />
          <RoomBanners controls={controls} />
          <RoomLayout />
          <CaptionsOverlay />
          <FlyingReactions />
          <OutgoingCall callees={callees} />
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
        onCall={handleCall}
        onClose={() => setDialog(null)}
      />
      <LayoutDialog />
      <SettingsDialog />
      <ShortcutsDialog />
    </div>
  );
}

export default RoomStage;
