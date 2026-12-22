import { Button } from "antd";
import { DisconnectReason } from "livekit-client";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import MessageScreen from "../components/MessageScreen";

const HOME_AFTER_SECONDS = 60;

interface PostCallScreenProps {
  /** Missing when the connection failed. */
  reason?: DisconnectReason;
  onRejoin: () => void;
  onAsk: () => void;
}

function PostCallScreen({ reason, onRejoin, onAsk }: PostCallScreenProps) {
  const navigate = useNavigate();
  const homeButton = (
    <Button type="primary" size="large" onClick={() => navigate("/meet")}>
      Quay lại màn hình chính
    </Button>
  );

  switch (reason) {
    case DisconnectReason.CLIENT_INITIATED:
      return (
        <MessageScreen
          title="Bạn đã rời khỏi cuộc họp"
          description={<HomeCountdown />}
        >
          <Button size="large" onClick={onRejoin}>
            Tham gia lại
          </Button>
          {homeButton}
        </MessageScreen>
      );
    case DisconnectReason.PARTICIPANT_REMOVED:
      return (
        <MessageScreen title="Bạn đã bị người tổ chức xoá khỏi cuộc họp">
          <Button size="large" onClick={onAsk}>
            Yêu cầu tham gia lại
          </Button>
          {homeButton}
        </MessageScreen>
      );
    case DisconnectReason.ROOM_DELETED:
      return (
        <MessageScreen title="Cuộc họp đã kết thúc">{homeButton}</MessageScreen>
      );
    case DisconnectReason.DUPLICATE_IDENTITY:
      return (
        <MessageScreen title="Bạn đã tham gia cuộc họp này trên thiết bị khác">
          <Button size="large" onClick={onRejoin}>
            Chuyển về đây
          </Button>
          {homeButton}
        </MessageScreen>
      );
    default:
      return (
        <MessageScreen
          title="Đã mất kết nối với cuộc họp"
          description="Hãy kiểm tra kết nối mạng rồi thử lại"
        >
          <Button size="large" onClick={onRejoin}>
            Tham gia lại
          </Button>
          {homeButton}
        </MessageScreen>
      );
  }
}

function HomeCountdown() {
  const navigate = useNavigate();
  const [seconds, setSeconds] = useState(HOME_AFTER_SECONDS);

  useEffect(() => {
    const interval = window.setInterval(
      () => setSeconds((left) => left - 1),
      1000,
    );
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (seconds <= 0) navigate("/meet");
  }, [seconds, navigate]);

  return `Quay lại màn hình chính sau ${Math.max(0, seconds)} giây`;
}

export default PostCallScreen;
