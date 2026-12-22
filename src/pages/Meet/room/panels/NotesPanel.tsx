import { Button } from "antd";
import { useState } from "react";
import { toast } from "react-toastify";

import { enableNotes } from "@/services/meetingApi";

import { getMeetingErrorMessage } from "../../utils/meetingError";
import { NOTES_PRIVACY_NOTICE } from "../../utils/notes";
import { useMeetingRoomState } from "../hooks/useMeetingRoomState";
import { useMyMeetingRole } from "../hooks/useMyMeetingRole";
import { useMeetingUi } from "../MeetingUiContext";

function NotesPanel() {
  const { code } = useMeetingUi();
  const { canModerate } = useMyMeetingRole();
  const { notes } = useMeetingRoomState();
  const [isBusy, setIsBusy] = useState(false);

  const handleEnable = async () => {
    setIsBusy(true);
    try {
      await enableNotes(code);
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không bật được ghi chú AI"));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 px-5 pb-5 text-sm">
      <p className="m-0 text-[#bdc1c6]">
        Khi cuộc họp kết thúc, AI viết tóm tắt, các ý chính, quyết định và việc
        cần làm, rồi gửi cho người tổ chức. Bản chép lời cũng được bật để có nội
        dung.
      </p>
      {notes.active ? (
        <p role="status" className="m-0 rounded-xl bg-[#3c4043] p-4">
          Đang ghi chú bằng AI. Ghi chú sẽ có sau khi cuộc họp kết thúc.
        </p>
      ) : canModerate ? (
        <Button
          type="primary"
          size="large"
          loading={isBusy}
          onClick={handleEnable}
        >
          Bật ghi chú
        </Button>
      ) : (
        <p className="m-0 text-[#9aa0a6]">
          Chỉ người tổ chức mới bật được ghi chú AI.
        </p>
      )}
      <p className="m-0 text-xs text-[#9aa0a6]">{NOTES_PRIVACY_NOTICE}</p>
    </div>
  );
}

export default NotesPanel;
