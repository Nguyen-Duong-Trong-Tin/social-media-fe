import { useParticipants } from "@livekit/components-react";
import { Dropdown } from "antd";
import type { MenuProps } from "antd";
import {
  Captions,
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
  Users,
  Video,
  VideoOff,
} from "lucide-react";
import type { ReactNode } from "react";

import { useIsMobile } from "@/hooks/useIsMobile";

import Clock from "./Clock";
import ControlButton from "./ControlButton";
import DeviceMenuButton from "./DeviceMenuButton";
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
  const { code, choices, panel, togglePanel, setDialog } = useMeetingUi();
  const { canModerate } = useMyMeetingRole();
  const participants = useParticipants();

  const panelButtons: PanelButton[] = [
    { name: "details", label: "Chi tiết cuộc họp", icon: <Info /> },
    {
      name: "people",
      label: "Mọi người",
      icon: <Users />,
      badge: participants.length,
    },
    {
      name: "chat",
      label: "Trò chuyện với mọi người",
      icon: <MessageSquareText />,
    },
    { name: "activities", label: "Hoạt động", icon: <Shapes /> },
  ];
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
          ...panelButtons.map(({ name, label, icon, badge }) => ({
            key: name,
            icon,
            label: badge ? `${label} (${badge})` : label,
            onClick: () => togglePanel(name),
          })),
          { type: "divider" as const },
        ]
      : []),
    {
      key: "layout",
      icon: <LayoutDashboard />,
      label: "Thay đổi bố cục",
      onClick: () => setDialog("layout"),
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
            <ControlButton
              label="Phụ đề (sắp ra mắt)"
              icon={<Captions />}
              disabled
            />
            <ControlButton
              label="Biểu tượng cảm xúc (sắp ra mắt)"
              icon={<Smile />}
              disabled
            />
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
            <ControlButton
              label="Giơ tay (sắp ra mắt)"
              icon={<Hand />}
              disabled
            />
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
