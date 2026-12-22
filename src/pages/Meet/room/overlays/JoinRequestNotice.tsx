import { Button, notification } from "antd";
import { useEffect } from "react";

import { useJoinRequests } from "../contexts/JoinRequestsContext";
import { useMeetingUi } from "../MeetingUiContext";

const KEY = "join-requests";

/** Tells the hosts that somebody is waiting while the people panel is closed. */
function JoinRequestNotice() {
  const { requests, approve } = useJoinRequests();
  const { panel, setPanel } = useMeetingUi();
  const [api, holder] = notification.useNotification();

  useEffect(() => {
    if (!requests.length || panel === "people") {
      api.destroy(KEY);
      return;
    }

    const [first] = requests;
    const isSingle = requests.length === 1;
    api.open({
      key: KEY,
      duration: 0,
      placement: "topRight",
      title: isSingle
        ? `${first.fullName} muốn tham gia cuộc gọi này`
        : `${requests.length} người muốn tham gia`,
      actions: (
        <div className="flex gap-2">
          <Button size="small" onClick={() => setPanel("people")}>
            Xem
          </Button>
          {isSingle && (
            <Button
              size="small"
              type="primary"
              onClick={() => approve(first.userId)}
            >
              Cho phép
            </Button>
          )}
        </div>
      ),
    });
  }, [api, requests, panel, setPanel, approve]);

  return holder;
}

export default JoinRequestNotice;
