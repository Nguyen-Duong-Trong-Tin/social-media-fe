import { useParticipants } from "@livekit/components-react";
import { Dropdown } from "antd";
import type { MenuProps } from "antd";
import {
  Captions,
  CircleDot,
  EllipsisVertical,
  Hand,
  Info,
  Keyboard,
  LayoutDashboard,
  MessageSquareText,
  Mic,
  MicOff,
  ScreenShare,
  ScreenShareOff,
  Settings,
  Shapes,
  ShieldCheck,
  Smile,
  Sparkles,
  Split,
  Users,
  Video,
  VideoOff,
} from "lucide-react";
import type { ReactNode } from "react";

import { useIsMobile } from "@/hooks/useIsMobile";

import {
  EFFECTS_UNSUPPORTED,
  useEffectsSupport,
} from "../hooks/useCameraEffect";
import Clock from "./Clock";
import ControlButton from "./ControlButton";
import { useActivities } from "./contexts/ActivitiesContext";
import { useCaptions } from "./contexts/CaptionsContext";
import { useChat } from "./contexts/ChatContext";
import { useReactions } from "./contexts/ReactionsContext";
import { useRecording } from "./contexts/RecordingContext";
import DeviceMenuButton from "./DeviceMenuButton";
import { useCanReact } from "./hooks/useCanReact";
import { useHand } from "./hooks/useHand";
import { canPresent } from "./hooks/useMediaControls";
import type { MediaControls } from "./hooks/useMediaControls";
import { useMyMeetingRole } from "./hooks/useMyMeetingRole";
import LeaveButton from "./LeaveButton";
import { useMeetingUi } from "./MeetingUiContext";
import type { PanelName } from "./MeetingUiContext";

interface PanelButton {
  name: PanelName;
  label: string;
  icon: ReactNode;
  badge?: number;
}

const getPresentLabel = ({ presentLocked, presenting }: MediaControls) => {
  if (presenting) return "Dừng trình bày";
  return presentLocked
    ? "Người tổ chức đã tắt tính năng chia sẻ màn hình"
    : "Trình bày ngay";
};

function ControlBar({ controls }: { controls: MediaControls }) {
  const isMobile = useIsMobile();
  const {
    code,
    breakout,
    isGuest,
    choices,
    panel,
    setPanel,
    togglePanel,
    setDialog,
  } = useMeetingUi();
  const { canModerate, isOrganizer } = useMyMeetingRole();
  const participants = useParticipants();
  const { unread } = useChat();
  const { isBarOpen, toggleBar } = useReactions();
  const { isRecording } = useRecording();
  const { newPolls, newQuestions } = useActivities();
  const captions = useCaptions();
  const captionsOn = captions.isShown && captions.isActive;
  const captionsLabel = captionsOn ? "Tắt phụ đề" : "Bật phụ đề";
  const canReact = useCanReact();
  const hand = useHand();
  const canUseEffects = useEffectsSupport();

  const canRaiseHand = !breakout && !isGuest;

  const panelButtons: PanelButton[] = [
    { name: "details", label: "Chi tiết cuộc họp", icon: <Info /> },
    {
      name: "people",
      label: "Mọi người",
      icon: <Users />,
      badge: participants.length,
    },
  ];
  // Chat, polls and the like belong to the main room and need an account
  if (!breakout && !isGuest) {
    panelButtons.push(
      {
        name: "chat",
        label: "Trò chuyện với mọi người",
        icon: <MessageSquareText />,
        badge: unread,
      },
      {
        name: "activities",
        label: "Hoạt động",
        icon: <Shapes />,
        badge: newPolls + newQuestions,
      },
    );
  } else if (breakout && isOrganizer) {
    panelButtons.push({
      name: "breakouts",
      label: "Phòng nhóm nhỏ",
      icon: <Split />,
    });
  }
  if (canModerate) {
    panelButtons.push({
      name: "host",
      label: "Điều khiển của người tổ chức",
      icon: <ShieldCheck />,
    });
  }

  const moreItems: MenuProps["items"] = [
    ...(isMobile
      ? [
          ...(canRaiseHand
            ? [
                {
                  key: "hand",
                  icon: <Hand />,
                  label: hand.raised ? "Hạ tay" : "Giơ tay",
                  onClick: hand.toggleHand,
                },
              ]
            : []),
          ...(breakout
            ? []
            : [
                {
                  key: "captions",
                  icon: <Captions />,
                  label: captionsLabel,
                  onClick: captions.toggleShown,
                },
              ]),
          ...(canReact
            ? [
                {
                  key: "reactions",
                  icon: <Smile />,
                  label: "Biểu tượng cảm xúc",
                  onClick: toggleBar,
                },
              ]
            : []),
          ...panelButtons.map(({ name, label, icon, badge }) => ({
            key: name,
            icon,
            label: badge ? `${label} (${badge})` : label,
            onClick: () => togglePanel(name),
          })),
          { type: "divider" as const },
        ]
      : []),
    ...(canModerate
      ? [
          {
            key: "recording",
            icon: <CircleDot />,
            label: isRecording ? "Dừng ghi cuộc họp" : "Ghi lại cuộc họp",
            onClick: () => setPanel("recording"),
          },
        ]
      : []),
    {
      key: "layout",
      icon: <LayoutDashboard />,
      label: "Thay đổi bố cục",
      onClick: () => setDialog("layout"),
    },
    {
      key: "effects",
      icon: <Sparkles />,
      label: "Áp dụng hiệu ứng hình ảnh",
      title: canUseEffects === false ? EFFECTS_UNSUPPORTED : "",
      disabled: !canUseEffects,
      onClick: () => setPanel("effects"),
    },
    {
      key: "settings",
      icon: <Settings />,
      label: "Cài đặt",
      onClick: () => setDialog("settings"),
    },
    {
      key: "shortcuts",
      icon: <Keyboard />,
      label: "Phím tắt",
      onClick: () => setDialog("shortcuts"),
    },
  ];

  return (
    <footer className="grid h-20 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 px-4">
      <div className="hidden min-w-0 items-center gap-3 font-medium md:flex">
        <Clock />
        <span className="h-4 w-px bg-[#5f6368]" />
        <span className="truncate">{code}</span>
      </div>

      <div className="col-start-2 flex items-center gap-2 md:gap-3">
        <div className="flex items-center">
          {!isMobile && (
            <DeviceMenuButton
              kind="audioinput"
              label="Chọn micrô"
              onSelected={choices.setMicId}
            />
          )}
          <ControlButton
            label={
              controls.micOn
                ? "Tắt micrô"
                : controls.micLocked
                  ? "Người tổ chức đã tắt micrô của mọi người"
                  : "Bật micrô"
            }
            icon={controls.micOn ? <Mic /> : <MicOff />}
            off={!controls.micOn}
            disabled={controls.micLocked && !controls.micOn}
            onClick={controls.toggleMic}
          />
        </div>
        <div className="flex items-center">
          {!isMobile && (
            <DeviceMenuButton
              kind="videoinput"
              label="Chọn máy ảnh"
              onSelected={choices.setCameraId}
            />
          )}
          <ControlButton
            label={
              controls.cameraOn
                ? "Tắt máy ảnh"
                : controls.cameraLocked
                  ? "Người tổ chức đã tắt máy ảnh của mọi người"
                  : "Bật máy ảnh"
            }
            icon={controls.cameraOn ? <Video /> : <VideoOff />}
            off={!controls.cameraOn}
            disabled={controls.cameraLocked && !controls.cameraOn}
            onClick={controls.toggleCamera}
          />
        </div>
        {!isMobile && (
          <>
            {!breakout && (
              <ControlButton
                label={captionsLabel}
                icon={<Captions />}
                active={captionsOn}
                onClick={captions.toggleShown}
              />
            )}
            {canReact && (
              <ControlButton
                label="Gửi biểu tượng cảm xúc"
                icon={<Smile />}
                active={isBarOpen}
                onClick={toggleBar}
              />
            )}
            {canPresent && (
              <ControlButton
                label={getPresentLabel(controls)}
                icon={
                  controls.presenting ? <ScreenShareOff /> : <ScreenShare />
                }
                active={controls.presenting}
                disabled={controls.presentLocked && !controls.presenting}
                onClick={controls.togglePresenting}
              />
            )}
            {canRaiseHand && (
              <ControlButton
                label={hand.raised ? "Hạ tay" : "Giơ tay"}
                icon={<Hand />}
                active={hand.raised}
                onClick={hand.toggleHand}
              />
            )}
          </>
        )}
        <Dropdown
          trigger={["click"]}
          placement="top"
          menu={{ items: moreItems, className: "[&_svg]:size-4.5" }}
        >
          <button
            type="button"
            aria-label="Tuỳ chọn khác"
            className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-[#3c4043] text-[#e8eaed] hover:bg-[#4a4e52]"
          >
            <EllipsisVertical size={20} />
          </button>
        </Dropdown>
        <LeaveButton />
      </div>

      <div className="hidden justify-end gap-0.5 md:flex">
        {panelButtons.map(({ name, label, icon, badge }) => (
          <ControlButton
            key={name}
            plain
            label={label}
            icon={icon}
            badge={badge}
            active={panel === name}
            onClick={() => togglePanel(name)}
          />
        ))}
      </div>
    </footer>
  );
}

export default ControlBar;
