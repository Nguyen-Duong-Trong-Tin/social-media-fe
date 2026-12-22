import {
  Captions,
  CircleDot,
  ListChecks,
  MessageCircleQuestion,
  NotebookPen,
  Split,
} from "lucide-react";
import type { ReactNode } from "react";

interface Activity {
  icon: ReactNode;
  title: string;
  description: string;
}

const ACTIVITIES: Activity[] = [
  {
    icon: <CircleDot />,
    title: "Ghi lại",
    description: "Ghi lại cuộc họp để xem sau",
  },
  {
    icon: <Captions />,
    title: "Phụ đề và bản chép lời",
    description: "Hiện và lưu lại lời nói trong cuộc họp",
  },
  {
    icon: <NotebookPen />,
    title: "Ghi chú cho tôi",
    description: "Tự động tóm tắt nội dung cuộc họp",
  },
  {
    icon: <ListChecks />,
    title: "Bình chọn",
    description: "Hỏi ý kiến mọi người",
  },
  {
    icon: <MessageCircleQuestion />,
    title: "Hỏi đáp",
    description: "Thu thập câu hỏi của người tham gia",
  },
  {
    icon: <Split />,
    title: "Phòng nhóm nhỏ",
    description: "Chia mọi người thành các nhóm",
  },
];

function ActivitiesPanel() {
  return (
    <ul className="m-0 flex list-none flex-col gap-1 px-3 pb-5">
      {ACTIVITIES.map(({ icon, title, description }) => (
        <li
          key={title}
          className="flex items-center gap-4 rounded-xl p-3 opacity-70"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#3c4043] [&_svg]:size-5">
            {icon}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">{title}</span>
            <span className="block text-xs text-[#9aa0a6]">{description}</span>
          </span>
          <span className="shrink-0 rounded-full bg-[#3c4043] px-2 py-0.5 text-[11px]">
            Sắp ra mắt
          </span>
        </li>
      ))}
    </ul>
  );
}

export default ActivitiesPanel;
