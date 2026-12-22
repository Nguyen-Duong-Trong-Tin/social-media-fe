/** Why a microphone or a camera could not be opened, and what to do about it. */
export const getDeviceErrorMessage = (error: Error, device: string) => {
  switch (error.name) {
    case "NotAllowedError":
    case "SecurityError":
      return `Trình duyệt đang chặn ${device}. Hãy bấm vào biểu tượng cạnh thanh địa chỉ, cho phép dùng ${device} rồi tải lại trang.`;
    case "NotFoundError":
    case "OverconstrainedError":
      return `Không tìm thấy ${device} nào. Hãy kiểm tra xem thiết bị đã được cắm chưa.`;
    case "NotReadableError":
      return `Không mở được ${device}. Có thể một ứng dụng khác đang dùng thiết bị này.`;
    default:
      return `Không mở được ${device}.`;
  }
};
