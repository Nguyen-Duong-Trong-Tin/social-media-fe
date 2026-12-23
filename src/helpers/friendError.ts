import { getErrorMessage } from "@/services/http";

const MESSAGES: Record<string, string> = {
  CANNOT_FRIEND_SELF: "Bạn không thể kết bạn với chính mình",
  CANNOT_BLOCK_SELF: "Bạn không thể chặn chính mình",
  BLOCKED: "Bạn không thể kết bạn với người này",
  NOT_REQUEST_RECEIVER: "Lời mời này không phải gửi cho bạn",
  NOT_REQUEST_SENDER: "Lời mời này không phải do bạn gửi",
  ALREADY_FRIENDS: "Hai bạn đã là bạn bè",
  REQUEST_ALREADY_SENT: "Bạn đã gửi lời mời cho người này",
  REQUEST_NOT_PENDING: "Lời mời này không còn hiệu lực",
  REQUEST_COOLDOWN: "Bạn có thể gửi lại lời mời sau ít ngày",
  NOT_FRIENDS: "Hai bạn không còn là bạn bè",
  FRIEND_LIMIT_REACHED: "Một trong hai người đã có tối đa 5000 bạn bè",
  TOO_MANY_REQUESTS: "Bạn đang gửi lời mời quá nhanh",
};

export const getFriendErrorCode = (error: unknown) => getErrorMessage(error, "");

export const getFriendErrorMessage = (error: unknown) =>
  MESSAGES[getFriendErrorCode(error)] ?? "Đã có lỗi xảy ra, hãy thử lại";
