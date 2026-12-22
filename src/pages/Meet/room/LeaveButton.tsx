import { useRoomContext } from "@livekit/components-react";
import { Dropdown, Modal, Tooltip } from "antd";
import { Phone } from "lucide-react";
import { toast } from "react-toastify";

import { endMeeting } from "@/services/meetingApi";

import { getMeetingErrorMessage } from "../utils/meetingError";
import { useBreakouts } from "./contexts/BreakoutContext";
import { useMyMeetingRole } from "./hooks/useMyMeetingRole";
import { useMeetingUi } from "./MeetingUiContext";

function LeaveButton() {
  const room = useRoomContext();
  const { code, breakout } = useMeetingUi();
  const { canModerate } = useMyMeetingRole();
  const { enter } = useBreakouts();
  const hasMenu = canModerate || Boolean(breakout);
  const [modal, modalHolder] = Modal.useModal();

  const leave = () => room.disconnect();

  const confirmEnd = () =>
    modal.confirm({
      title: "Kết thúc cuộc gọi cho mọi người?",
      content: "Mọi người sẽ bị ngắt khỏi cuộc họp.",
      okText: "Kết thúc",
      okButtonProps: { danger: true },
      cancelText: "Huỷ",
      onOk: async () => {
        try {
          await endMeeting(code);
        } catch (error) {
          toast.error(
            getMeetingErrorMessage(error, "Không kết thúc được cuộc họp"),
          );
        }
      },
    });

  const button = (
    <button
      type="button"
      aria-label="Rời khỏi cuộc gọi"
      onClick={hasMenu ? undefined : leave}
      className="flex h-11 w-16 cursor-pointer items-center justify-center rounded-full bg-[#ea4335] text-white hover:bg-[#d93025]"
    >
      <Phone size={22} className="rotate-[135deg]" />
    </button>
  );

  return (
    <>
      {modalHolder}
      {hasMenu ? (
        <Dropdown
          trigger={["click"]}
          placement="top"
          menu={{
            items: [
              ...(breakout
                ? [
                    {
                      key: "return",
                      label: "Quay lại phòng chính",
                      onClick: () => enter(null),
                    },
                  ]
                : []),
              { key: "leave", label: "Rời cuộc gọi", onClick: leave },
              ...(canModerate
                ? [
                    {
                      key: "end",
                      danger: true,
                      label: "Kết thúc cuộc gọi cho mọi người",
                      onClick: confirmEnd,
                    },
                  ]
                : []),
            ],
          }}
        >
          {button}
        </Dropdown>
      ) : (
        <Tooltip title="Rời khỏi cuộc gọi">{button}</Tooltip>
      )}
    </>
  );
}

export default LeaveButton;
