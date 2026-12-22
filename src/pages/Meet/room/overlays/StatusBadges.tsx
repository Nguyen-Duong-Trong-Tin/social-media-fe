import { Tooltip } from "antd";
import { FileText, Sparkles } from "lucide-react";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { toast } from "react-toastify";

import { NOTES_PRIVACY_NOTICE } from "../../utils/notes";
import { useCaptions } from "../contexts/CaptionsContext";
import { useRecording } from "../contexts/RecordingContext";
import { useMeetingRoomState } from "../hooks/useMeetingRoomState";

/** What is being kept of this meeting. Everyone sees it. */
function StatusBadges() {
  const { isRecording } = useRecording();
  const { isTranscribing } = useCaptions();
  const {
    notes: { active: isTakingNotes },
  } = useMeetingRoomState();

  useEffect(() => {
    if (!isTakingNotes) return;
    toast.info(`Đang ghi chú bằng AI. ${NOTES_PRIVACY_NOTICE}`, {
      toastId: "notes",
      autoClose: 8000,
    });
  }, [isTakingNotes]);

  return (
    <div className="pointer-events-none absolute top-3 left-3 z-20 flex flex-wrap gap-2 *:pointer-events-auto">
      {isRecording && (
        <Badge label="Cuộc họp này đang được ghi lại">
          <span className="size-2.5 animate-pulse rounded-full bg-[#ea4335]" />
          REC
        </Badge>
      )}
      {isTranscribing && (
        <Badge label="Lời nói trong cuộc họp đang được lưu lại">
          <FileText size={13} />
          Đang chép lời
        </Badge>
      )}
      {isTakingNotes && (
        <Badge label={NOTES_PRIVACY_NOTICE}>
          <Sparkles size={13} />
          Đang ghi chú bằng AI
        </Badge>
      )}
    </div>
  );
}

function Badge({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip title={label} placement="bottomLeft">
      <div
        role="status"
        aria-label={label}
        className="flex items-center gap-1.5 rounded-md bg-[#202124]/85 px-2 py-1 text-xs font-medium"
      >
        {children}
      </div>
    </Tooltip>
  );
}

export default StatusBadges;
