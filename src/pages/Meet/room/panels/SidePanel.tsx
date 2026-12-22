import { Drawer } from "antd";
import { X } from "lucide-react";
import type { ReactNode } from "react";

import { useIsMobile } from "@/hooks/useIsMobile";

import { useMeetingUi } from "../MeetingUiContext";
import type { PanelName } from "../MeetingUiContext";
import ActivitiesPanel from "./ActivitiesPanel";
import BreakoutsPanel from "./BreakoutsPanel";
import CaptionsPanel from "./CaptionsPanel";
import ChatPanel from "./ChatPanel";
import DetailsPanel from "./DetailsPanel";
import EffectsPanel from "./EffectsPanel";
import HostPanel from "./HostPanel";
import NotesPanel from "./NotesPanel";
import PeoplePanel from "./PeoplePanel";
import PollsPanel from "./PollsPanel";
import QuestionsPanel from "./QuestionsPanel";
import RecordingPanel from "./RecordingPanel";

const TITLES: Record<PanelName, string> = {
  details: "Chi tiết cuộc họp",
  people: "Mọi người",
  chat: "Tin nhắn trong cuộc gọi",
  activities: "Hoạt động",
  host: "Điều khiển của người tổ chức",
  recording: "Ghi lại",
  effects: "Hiệu ứng",
  captions: "Phụ đề và bản chép lời",
  notes: "Ghi chú cho tôi",
  polls: "Bình chọn",
  questions: "Hỏi đáp",
  breakouts: "Phòng nhóm nhỏ",
};

const CONTENTS: Record<PanelName, ReactNode> = {
  details: <DetailsPanel />,
  people: <PeoplePanel />,
  chat: <ChatPanel />,
  activities: <ActivitiesPanel />,
  host: <HostPanel />,
  recording: <RecordingPanel />,
  effects: <EffectsPanel />,
  captions: <CaptionsPanel />,
  notes: <NotesPanel />,
  polls: <PollsPanel />,
  questions: <QuestionsPanel />,
  breakouts: <BreakoutsPanel />,
};

/** Column on the right, or a drawer from the bottom on small screens. */
function SidePanel() {
  const isMobile = useIsMobile();
  const { panel, setPanel } = useMeetingUi();
  const close = () => setPanel(null);

  if (isMobile) {
    return (
      <Drawer
        open={Boolean(panel)}
        onClose={close}
        placement="bottom"
        size={Math.round(window.innerHeight * 0.8)}
        title={panel && TITLES[panel]}
        styles={{ body: { padding: 0 } }}
      >
        {panel && CONTENTS[panel]}
      </Drawer>
    );
  }

  if (!panel) return null;

  return (
    <aside
      aria-label={TITLES[panel]}
      className="flex w-90 shrink-0 flex-col overflow-hidden rounded-xl bg-[#2d2e30]"
    >
      <header className="flex shrink-0 items-center justify-between py-3 pr-3 pl-5">
        <h2 className="m-0 text-lg font-normal">{TITLES[panel]}</h2>
        <button
          type="button"
          aria-label="Đóng"
          onClick={close}
          className="flex size-10 cursor-pointer items-center justify-center rounded-full hover:bg-white/10"
        >
          <X size={20} />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">{CONTENTS[panel]}</div>
    </aside>
  );
}

export default SidePanel;
