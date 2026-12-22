import type { MeetingAccessType } from "@/interfaces/meeting.interface";

export const ACCESS_TYPES: {
  value: MeetingAccessType;
  label: string;
  description: string;
}[] = [
  {
    value: "OPEN",
    label: "Mở",
    description: "Ai đã đăng nhập và có đường liên kết đều vào thẳng",
  },
  {
    value: "TRUSTED",
    label: "Tin cậy",
    description:
      "Thành viên nhóm và người được mời vào thẳng, người khác phải xin tham gia",
  },
  {
    value: "RESTRICTED",
    label: "Hạn chế",
    description: "Chỉ thành viên nhóm và người được mời mới vào được",
  },
];
