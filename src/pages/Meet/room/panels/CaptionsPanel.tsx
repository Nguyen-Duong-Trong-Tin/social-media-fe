import { Button, Switch } from "antd";

import { canRecognizeSpeech } from "../../utils/speechRecognition";
import {
  NO_SPEECH_NOTICE,
  PRIVACY_NOTICE,
  useCaptions,
} from "../contexts/CaptionsContext";
import { useMyMeetingRole } from "../hooks/useMyMeetingRole";
import { useMeetingUi } from "../MeetingUiContext";

function CaptionsPanel() {
  const { setDialog } = useMeetingUi();
  const { canModerate } = useMyMeetingRole();
  const {
    isActive,
    isShown,
    toggleShown,
    setActive,
    isTranscribing,
    setTranscribing,
    isBusy,
  } = useCaptions();

  return (
    <div className="flex flex-col gap-6 px-5 pb-5 text-sm">
      {!canRecognizeSpeech && (
        <p className="m-0 rounded-lg bg-[#fdd663] p-3 text-[#202124]">
          {NO_SPEECH_NOTICE}
        </p>
      )}

      <section className="flex flex-col gap-3">
        <h3 className="m-0 text-base font-medium">Phụ đề</h3>
        <label className="flex items-center justify-between gap-4">
          Hiện phụ đề trên máy của tôi
          <Switch
            aria-label="Hiện phụ đề trên máy của tôi"
            checked={isShown && isActive}
            loading={isBusy}
            onChange={toggleShown}
          />
        </label>
        {canModerate && (
          <label className="flex items-center justify-between gap-4">
            Phụ đề cho cả cuộc họp
            <Switch
              aria-label="Phụ đề cho cả cuộc họp"
              checked={isActive}
              loading={isBusy}
              onChange={setActive}
            />
          </label>
        )}
        <Button
          type="link"
          className="self-start px-0!"
          onClick={() => setDialog("settings")}
        >
          Đổi cỡ chữ và ngôn ngữ bạn nói
        </Button>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="m-0 text-base font-medium">Bản chép lời</h3>
        <p className="m-0 text-[#bdc1c6]">
          Lưu lại lời nói của mọi người thành văn bản. Người đã tham dự xem và
          tải về được sau buổi họp.
        </p>
        {canModerate ? (
          <Button
            type={isTranscribing ? "default" : "primary"}
            danger={isTranscribing}
            size="large"
            loading={isBusy}
            onClick={() => setTranscribing(!isTranscribing)}
          >
            {isTranscribing ? "Dừng chép lời" : "Bắt đầu chép lời"}
          </Button>
        ) : (
          <p className="m-0 text-[#9aa0a6]">
            {isTranscribing
              ? "Cuộc họp đang được chép lời."
              : "Chỉ người tổ chức mới bật được bản chép lời."}
          </p>
        )}
      </section>

      <p className="m-0 text-xs text-[#9aa0a6]">{PRIVACY_NOTICE}</p>
    </div>
  );
}

export default CaptionsPanel;
