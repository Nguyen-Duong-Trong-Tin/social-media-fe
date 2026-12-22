import { getErrorMessage } from "@/services/http";

const MESSAGES: Record<string, string> = {
  ASK_TO_JOIN: "Bạn cần gửi yêu cầu tham gia",
  WAIT_FOR_HOST: "Cuộc họp chưa bắt đầu, hãy chờ người tổ chức",
  ACCESS_DENIED: "Bạn không được phép tham gia cuộc họp này",
  NOT_HOST: "Chỉ người tổ chức mới làm được việc này",
  NOT_GROUP_MANAGER: "Bạn cần là chủ nhóm hoặc giáo viên của nhóm",
  NOT_IN_MEETING: "Bạn không ở trong cuộc họp",
  CHAT_DISABLED: "Người tổ chức đã tắt tính năng trò chuyện",
  MEETING_NOT_LIVE: "Cuộc họp chưa bắt đầu hoặc đã kết thúc",
  PARTICIPANT_NOT_IN_ROOM: "Người này không còn ở trong cuộc họp",
  ALREADY_RECORDING: "Cuộc họp đang được ghi hình",
  NOT_RECORDING: "Cuộc họp không được ghi hình",
  RECORDING_NOT_READY: "Bản ghi chưa sẵn sàng",
  TRANSCRIPT_NOT_ACTIVE: "Cuộc họp không được chép lời",
  POLL_CLOSED: "Bình chọn này đã đóng",
  BREAKOUTS_ALREADY_OPEN: "Các phòng nhóm nhỏ đang mở",
  BREAKOUT_CLOSING: "Phòng nhóm nhỏ đang đóng",
  GUESTS_NOT_ALLOWED: "Cuộc họp này không nhận khách không có tài khoản",
  NOT_ASSIGNED: "Bạn không thuộc phòng nhóm nhỏ này",
  AI_NOT_CONFIGURED: "Hệ thống chưa được cấu hình để dùng Gemini",
  SESSION_NOT_ENDED: "Buổi họp chưa kết thúc",
  TOO_MANY_REQUESTS: "Bạn thao tác quá nhanh, hãy thử lại sau giây lát",
  STORAGE_UNAVAILABLE: "Kho lưu trữ bản ghi tạm thời không khả dụng",
  LIVEKIT_UNAVAILABLE: "Máy chủ họp tạm thời không khả dụng, vui lòng thử lại",
};

/** Error code of contract section 7, or "" when the backend sent something else. */
export const getMeetingErrorCode = (error: unknown) => {
  const code = getErrorMessage(error, "");
  return code in MESSAGES ? code : "";
};

export const getMeetingErrorMessage = (error: unknown, fallback: string) =>
  MESSAGES[getMeetingErrorCode(error)] ?? fallback;
