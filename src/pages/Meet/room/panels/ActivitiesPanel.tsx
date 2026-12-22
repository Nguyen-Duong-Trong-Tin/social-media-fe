import { Badge } from "antd";
import {
  Captions,
  CircleDot,
  ListChecks,
  MessageCircleQuestion,
  NotebookPen,
  Split,
} from "lucide-react";
import type { ReactNode } from "react";

import { useActivities } from "../contexts/ActivitiesContext";
import { useMyMeetingRole } from "../hooks/useMyMeetingRole";
import { useMeetingUi } from "../MeetingUiContext";
import type { PanelName } from "../MeetingUiContext";

interface Activity {
  icon: ReactNode;
  title: string;
  description: string;
  /** Opened by a click. Activities without one are still to come. */
  panel?: PanelName;
  hostOnly?: boolean;
}

const ACTIVITIES: Activity[] = [
  {
    icon: <CircleDot />,
    title: "Ghi lại",
    description: "Ghi lại cuộc họp để xem sau",
    panel: "recording",
    hostOnly: true,
  },
  {
    icon: <Captions />,
    title: "Phụ đề và bản chép lời",
    description: "Hiện và lưu lại lời nói trong cuộc họp",
    panel: "captions",
  },
  {
    icon: <NotebookPen />,
    title: "Ghi chú cho tôi",
    description: "Tự động tóm tắt nội dung cuộc họp",
    panel: "notes",
    hostOnly: true,
  },
  {
    icon: <ListChecks />,
    title: "Bình chọn",
    description: "Hỏi ý kiến mọi người",
    panel: "polls",
  },
  {
    icon: <MessageCircleQuestion />,
    title: "Hỏi đáp",
    description: "Thu thập câu hỏi của người tham gia",
    panel: "questions",
  },
  {
    icon: <Split />,
    title: "Phòng nhóm nhỏ",
    description: "Chia mọi người thành các nhóm",
    panel: "breakouts",
    hostOnly: true,
  },
];

function ActivitiesPanel() {
  const { setPanel } = useMeetingUi();
  const { canModerate } = useMyMeetingRole();
  const { newPolls, newQuestions } = useActivities();
  const badges: Partial<Record<PanelName, number>> = {
    polls: newPolls,
    questions: newQuestions,
  };

  return (
    <ul className="m-0 flex list-none flex-col gap-1 px-3 pb-5">
      {ACTIVITIES.filter(({ hostOnly }) => canModerate || !hostOnly).map(
        ({ icon, title, description, panel }) => (
          <li key={title}>
            <button
              type="button"
              disabled={!panel}
              onClick={() => panel && setPanel(panel)}
              className="flex w-full cursor-pointer items-center gap-4 rounded-xl p-3 text-left hover:bg-white/10 disabled:cursor-default disabled:bg-transparent disabled:opacity-70"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#3c4043] [&_svg]:size-5">
                {icon}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{title}</span>
                <span className="block text-xs text-[#9aa0a6]">
                  {description}
                </span>
              </span>
              {panel && <Badge count={badges[panel]} color="#1a73e8" />}
              {!panel && (
                <span className="shrink-0 rounded-full bg-[#3c4043] px-2 py-0.5 text-[11px]">
                  Sắp ra mắt
                </span>
              )}
            </button>
          </li>
        ),
      )}
    </ul>
  );
}

export default ActivitiesPanel;
