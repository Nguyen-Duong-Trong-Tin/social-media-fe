import { toast } from "react-toastify";

import { buildJoinUrl, copyToClipboard } from "./meetingCode";

export const copyJoinUrl = async (code: string) => {
  if (await copyToClipboard(buildJoinUrl(code))) {
    toast.success("Đã sao chép đường liên kết");
  } else {
    toast.error("Không sao chép được, bạn hãy chép tay đường liên kết");
  }
};
