import "dayjs/locale/vi";

import {
  Button,
  Checkbox,
  ConfigProvider,
  DatePicker,
  Form,
  Input,
  Modal,
  Radio,
  Select,
} from "antd";
import viVN from "antd/locale/vi_VN";
import dayjs, { type Dayjs } from "dayjs";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

import type {
  IMeeting,
  IMyGroup,
  MeetingAccessType,
} from "@/interfaces/meeting.interface";
import { getMyGroups } from "@/services/groupApi";
import {
  createMeeting,
  getInvitees,
  inviteToMeeting,
  removeInvitee,
  updateMeeting,
} from "@/services/meetingApi";

import { getMeetingErrorMessage } from "../utils/meetingError";
import MeetingLinkModal from "./MeetingLinkModal";
import UserSelect, { type SelectedUser } from "./UserSelect";

const API_DATE_FORMAT = "YYYY-MM-DDTHH:mm:ss";
const DEFAULT_MINUTES = 60;
/** Value of the group field for a personal meeting. */
const NO_GROUP = 0;

const ACCESS_TYPES: {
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

interface FormValues {
  title?: string;
  description?: string;
  groupId: number;
  start: Dayjs;
  end: Dayjs;
  accessType: MeetingAccessType;
  hostMustJoinFirst: boolean;
  invitees: SelectedUser[];
}

const getInitialValues = (
  meeting?: IMeeting | null,
  defaultGroupId?: number,
): FormValues => {
  const start = meeting?.scheduledStartAt
    ? dayjs(meeting.scheduledStartAt)
    : dayjs().startOf("hour").add(1, "hour");

  return {
    title: meeting?.title,
    description: meeting?.description ?? undefined,
    groupId: (meeting ? meeting.groupId : defaultGroupId) ?? NO_GROUP,
    start,
    end: meeting?.scheduledEndAt
      ? dayjs(meeting.scheduledEndAt)
      : start.add(DEFAULT_MINUTES, "minute"),
    accessType: meeting?.accessType ?? "TRUSTED",
    hostMustJoinFirst: meeting?.hostMustJoinFirst ?? Boolean(defaultGroupId),
    invitees: [],
  };
};

interface ScheduleFormProps {
  defaultGroupId?: number;
  meeting?: IMeeting | null;
  onCancel: () => void;
  onDone: (meeting: IMeeting) => void;
}

function ScheduleForm({
  defaultGroupId,
  meeting,
  onCancel,
  onDone,
}: ScheduleFormProps) {
  const [form] = Form.useForm<FormValues>();
  const [initialValues] = useState(() =>
    getInitialValues(meeting, defaultGroupId),
  );
  const [groups, setGroups] = useState<IMyGroup[]>([]);
  // Invitees when the form was opened; null until known, and then they can be edited
  const [oldInvitees, setOldInvitees] = useState<SelectedUser[] | null>(
    meeting ? null : [],
  );
  const [saving, setSaving] = useState(false);
  const meetingCode = meeting?.code;

  useEffect(() => {
    if (meetingCode) return;

    getMyGroups()
      .then((items) =>
        setGroups(
          items.filter(
            ({ myRole }) => myRole === "OWNER" || myRole === "TEACHER",
          ),
        ),
      )
      .catch(() => toast.error("Không tải được danh sách nhóm"));
  }, [meetingCode]);

  useEffect(() => {
    if (!meetingCode) return;

    let ignore = false;
    getInvitees(meetingCode)
      .then((items) => {
        if (ignore) return;
        const invitees = items.map(({ userId, fullName, avatar }) => ({
          id: userId,
          fullName,
          avatar,
        }));
        setOldInvitees(invitees);
        form.setFieldValue("invitees", invitees);
      })
      .catch(() => toast.error("Không tải được danh sách người được mời"));
    return () => {
      ignore = true;
    };
  }, [meetingCode, form]);

  const saveInvitees = async (code: string, invitees: SelectedUser[]) => {
    if (!oldInvitees) return;

    const added = invitees.filter(
      ({ id }) => !oldInvitees.some((user) => user.id === id),
    );
    const removed = oldInvitees.filter(
      ({ id }) => !invitees.some((user) => user.id === id),
    );
    await Promise.all(removed.map(({ id }) => removeInvitee(code, id)));
    if (added.length) {
      await inviteToMeeting(code, { userIds: added.map(({ id }) => id) });
    }
  };

  const handleFinish = async (values: FormValues) => {
    const dto = {
      title: values.title?.trim() || undefined,
      scheduledStartAt: values.start.format(API_DATE_FORMAT),
      scheduledEndAt: values.end.format(API_DATE_FORMAT),
      accessType: values.accessType,
      hostMustJoinFirst: values.hostMustJoinFirst,
    };
    const description = values.description?.trim() ?? "";

    setSaving(true);
    try {
      if (!meeting) {
        onDone(
          await createMeeting({
            ...dto,
            description: description || undefined,
            groupId: values.groupId || undefined,
            inviteeIds: values.invitees.map(({ id }) => id),
          }),
        );
        return;
      }

      // "" clears the description, a missing one would leave it unchanged
      const saved = await updateMeeting(meeting.code, { ...dto, description });
      try {
        await saveInvitees(meeting.code, values.invitees);
      } catch {
        toast.error("Đã lưu cuộc họp nhưng chưa cập nhật được người được mời");
      }
      onDone(saved);
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không lưu được cuộc họp"));
    } finally {
      setSaving(false);
    }
  };

  // A start moved past the end pushes the end too
  const handleValuesChange = (
    changed: Partial<FormValues>,
    values: FormValues,
  ) => {
    if (changed.groupId !== undefined) {
      form.setFieldValue("hostMustJoinFirst", changed.groupId !== NO_GROUP);
    }
    if (changed.start && !changed.start.isBefore(values.end)) {
      form.setFieldValue("end", changed.start.add(DEFAULT_MINUTES, "minute"));
    }
  };

  const groupOptions = [
    { value: NO_GROUP, label: "Không thuộc nhóm" },
    ...(meeting?.groupId
      ? [{ value: meeting.groupId, label: meeting.groupName ?? "" }]
      : groups.map(({ id, name }) => ({ value: id, label: name }))),
  ];

  return (
    <Form<FormValues>
      form={form}
      layout="vertical"
      initialValues={initialValues}
      onFinish={handleFinish}
      onValuesChange={handleValuesChange}
    >
      <Form.Item
        name="title"
        label="Tiêu đề"
        rules={[
          { max: 255, message: "Tiêu đề dài tối đa 255 ký tự" },
          ...(meeting
            ? [{ required: true, whitespace: true, message: "Hãy nhập tiêu đề" }]
            : []),
        ]}
      >
        <Input placeholder="Thêm tiêu đề" autoFocus />
      </Form.Item>

      <Form.Item name="description" label="Mô tả">
        <Input.TextArea placeholder="Thêm mô tả" autoSize={{ minRows: 2 }} />
      </Form.Item>

      <Form.Item name="groupId" label="Nhóm">
        {/* A meeting cannot move to another group */}
        <Select options={groupOptions} disabled={Boolean(meeting)} />
      </Form.Item>

      <div className="grid gap-x-4 sm:grid-cols-2">
        <Form.Item
          name="start"
          label="Bắt đầu"
          rules={[
            { required: true, message: "Hãy chọn giờ bắt đầu" },
            {
              validator: (_, value?: Dayjs) =>
                value &&
                value.isBefore(dayjs().subtract(1, "minute")) &&
                !value.isSame(initialValues.start)
                  ? Promise.reject(new Error("Giờ bắt đầu đã qua"))
                  : Promise.resolve(),
            },
          ]}
        >
          <DatePicker
            className="w-full"
            showTime={{ format: "HH:mm", minuteStep: 5 }}
            format="DD/MM/YYYY HH:mm"
            minDate={dayjs().startOf("day")}
          />
        </Form.Item>

        <Form.Item
          name="end"
          label="Kết thúc"
          dependencies={["start"]}
          rules={[
            { required: true, message: "Hãy chọn giờ kết thúc" },
            ({ getFieldValue }) => ({
              validator: (_, value?: Dayjs) =>
                value && !value.isAfter(getFieldValue("start"))
                  ? Promise.reject(new Error("Giờ kết thúc phải sau giờ bắt đầu"))
                  : Promise.resolve(),
            }),
          ]}
        >
          <DatePicker
            className="w-full"
            showTime={{ format: "HH:mm", minuteStep: 5 }}
            format="DD/MM/YYYY HH:mm"
          />
        </Form.Item>
      </div>

      <Form.Item name="accessType" label="Quyền truy cập">
        <Radio.Group className="flex flex-col gap-2">
          {ACCESS_TYPES.map(({ value, label, description }) => (
            <Radio key={value} value={value}>
              <span className="font-medium">{label}</span>
              <span className="block text-xs text-[#5f6368]">
                {description}
              </span>
            </Radio>
          ))}
        </Radio.Group>
      </Form.Item>

      <Form.Item name="hostMustJoinFirst" valuePropName="checked">
        <Checkbox>Người tổ chức phải tham gia trước</Checkbox>
      </Form.Item>

      {oldInvitees && (
        <Form.Item name="invitees" label="Mời người tham gia">
          <UserSelect />
        </Form.Item>
      )}

      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>Huỷ</Button>
        <Button
          type="primary"
          htmlType="submit"
          loading={saving}
          disabled={!oldInvitees}
        >
          Lưu
        </Button>
      </div>
    </Form>
  );
}

interface ScheduleMeetingModalProps {
  open: boolean;
  onClose: () => void;
  /** Group preselected for a new meeting. */
  defaultGroupId?: number;
  /** The meeting to edit; without it a new meeting is created. */
  meeting?: IMeeting | null;
  onSaved: (meeting: IMeeting) => void;
}

/** Keep it mounted while closed: it shows the link of the meeting after saving. */
function ScheduleMeetingModal({
  open,
  onClose,
  defaultGroupId,
  meeting,
  onSaved,
}: ScheduleMeetingModalProps) {
  const [savedCode, setSavedCode] = useState<string | null>(null);
  const [formClosed, setFormClosed] = useState(true);

  const handleDone = (saved: IMeeting) => {
    onSaved(saved);
    onClose();
    setSavedCode(saved.code);
  };

  return (
    <ConfigProvider locale={viVN} theme={{ token: { colorPrimary: "#1a73e8" } }}>
      <Modal
        open={open}
        onCancel={onClose}
        afterOpenChange={(isOpen) => setFormClosed(!isOpen)}
        footer={null}
        destroyOnHidden
        maskClosable={false}
        title={meeting ? "Sửa cuộc họp" : "Lên lịch cuộc họp"}
      >
        <ScheduleForm
          defaultGroupId={defaultGroupId}
          meeting={meeting}
          onCancel={onClose}
          onDone={handleDone}
        />
      </Modal>
      {/* Two modals at once would fight over the focus */}
      <MeetingLinkModal
        code={formClosed ? savedCode : null}
        onClose={() => setSavedCode(null)}
      />
    </ConfigProvider>
  );
}

export default ScheduleMeetingModal;
