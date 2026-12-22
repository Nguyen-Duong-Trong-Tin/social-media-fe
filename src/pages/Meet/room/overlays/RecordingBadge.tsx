import { Tooltip } from "antd";

import { useRecording } from "../contexts/RecordingContext";

function RecordingBadge() {
  const { isRecording } = useRecording();
  if (!isRecording) return null;

  return (
    <Tooltip title="Cuộc họp này đang được ghi lại" placement="bottomLeft">
      <div
        role="status"
        aria-label="Cuộc họp này đang được ghi lại"
        className="absolute top-3 left-3 z-20 flex items-center gap-1.5 rounded-md bg-[#202124]/85 px-2 py-1 text-xs font-medium"
      >
        <span className="size-2.5 animate-pulse rounded-full bg-[#ea4335]" />
        REC
      </div>
    </Tooltip>
  );
}

export default RecordingBadge;
