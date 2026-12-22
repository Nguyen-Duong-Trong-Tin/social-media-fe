import { Radio, Switch } from "antd";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import type { IMeetingUpdate } from "@/interfaces/meeting.interface";
import { updateMeeting } from "@/services/meetingApi";

import { ACCESS_TYPES } from "../../utils/accessTypes";
import { getMeetingErrorMessage } from "../../utils/meetingError";
import type { MeetingSettings } from "../../utils/roomMetadata";
import { useMeetingRoomState } from "../hooks/useMeetingRoomState";
import { useMeetingUi } from "../MeetingUiContext";

type AllowSetting =
  | "allowScreenShare"
  | "allowChat"
  | "allowReactions"
  | "allowMicrophone"
  | "allowCamera";

const ALLOW_SETTINGS: { key: AllowSetting; label: string }[] = [
  { key: "allowScreenShare", label: "Chia sẻ màn hình" },
  { key: "allowChat", label: "Gửi tin nhắn trò chuyện" },
  { key: "allowReactions", label: "Gửi biểu tượng cảm xúc" },
  { key: "allowMicrophone", label: "Bật micrô" },
  { key: "allowCamera", label: "Bật video" },
];

function HostPanel() {
  const { code, meeting } = useMeetingUi();
  const { settings } = useMeetingRoomState();
  // Shown at once; the room metadata then brings the same value to every host
  const [pending, setPending] = useState<Partial<MeetingSettings>>({});
  // The room metadata does not have this one
  const [hostMustJoinFirst, setHostMustJoinFirst] = useState(
    meeting.hostMustJoinFirst,
  );
  const current = { ...settings, ...pending };

  // Changes that have arrived are not pending any more, the others still are
  useEffect(() => {
    setPending(
      (old) =>
        Object.fromEntries(
          Object.entries(old).filter(
            ([key, value]) => settings[key as keyof MeetingSettings] !== value,
          ),
        ) as Partial<MeetingSettings>,
    );
  }, [settings]);

  // One after the other, so the room ends up with the last change
  const queue = useRef<Promise<void>>(Promise.resolve());
  const save = (changes: IMeetingUpdate, undo: () => void) => {
    queue.current = queue.current.then(async () => {
      try {
        await updateMeeting(code, changes);
      } catch (error) {
        undo();
        toast.error(getMeetingErrorMessage(error, "Không lưu được cài đặt"));
      }
    });
  };

  const change = (changes: Partial<MeetingSettings>) => {
    setPending((old) => ({ ...old, ...changes }));
    save(changes, () => setPending({}));
  };

  return (
    <div className="flex flex-col gap-6 px-5 pb-6">
      <section className="flex flex-col gap-3">
        <h3 className="m-0 text-sm font-medium text-[#9aa0a6]">
          Cho phép mọi người
        </h3>
        {ALLOW_SETTINGS.map(({ key, label }) => (
          <SettingSwitch
            key={key}
            label={label}
            checked={current[key]}
            onChange={(checked) => change({ [key]: checked })}
          />
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="m-0 text-sm font-medium text-[#9aa0a6]">
          Quyền truy cập cuộc họp
        </h3>
        <Radio.Group
          className="flex flex-col gap-3"
          value={current.accessType}
          onChange={(event) => change({ accessType: event.target.value })}
        >
          {ACCESS_TYPES.map(({ value, label, description }) => (
            <Radio key={value} value={value}>
              {label}
              <span className="block text-xs text-[#9aa0a6]">
                {description}
              </span>
            </Radio>
          ))}
        </Radio.Group>
        <SettingSwitch
          label="Cho phép khách không có tài khoản"
          disabled={current.accessType === "RESTRICTED"}
          checked={current.allowGuests && current.accessType !== "RESTRICTED"}
          onChange={(allowGuests) => change({ allowGuests })}
        />
      </section>

      <section className="flex flex-col gap-3">
        <SettingSwitch
          label="Người tổ chức phải tham gia trước"
          checked={hostMustJoinFirst}
          onChange={(checked) => {
            setHostMustJoinFirst(checked);
            save({ hostMustJoinFirst: checked }, () =>
              setHostMustJoinFirst(!checked),
            );
          }}
        />
        <SettingSwitch
          label="Tắt tiếng người tham gia khi vào"
          checked={current.muteOnEntry}
          onChange={(muteOnEntry) => change({ muteOnEntry })}
        />
      </section>
    </div>
  );
}

interface SettingSwitchProps {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

function SettingSwitch({
  label,
  checked,
  disabled,
  onChange,
}: SettingSwitchProps) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      {label}
      <Switch
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
      />
    </div>
  );
}

export default HostPanel;
