import { useMediaDeviceSelect } from "@livekit/components-react";
import { Modal, Select, Switch } from "antd";
import type { ReactNode } from "react";
import { toast } from "react-toastify";

import { canChooseSpeaker } from "../../hooks/useDeviceChoices";
import { useCaptions } from "../contexts/CaptionsContext";
import { CAPTION_LANGS, CAPTION_SIZES } from "../contexts/captionPrefs";
import { useAudioProcessing } from "../hooks/useAudioProcessing";
import { useVideoQuality } from "../hooks/useVideoQuality";
import type { QualityChoice } from "../hooks/useVideoQuality";
import { useMeetingUi } from "../MeetingUiContext";

const QUALITIES: { value: QualityChoice; label: string }[] = [
  { value: "AUTO", label: "Tự động" },
  { value: "HD", label: "HD 720p" },
  { value: "SD", label: "SD 360p" },
];

function SettingsDialog() {
  const { dialog, setDialog } = useMeetingUi();

  return (
    <Modal
      open={dialog === "settings"}
      onCancel={() => setDialog(null)}
      footer={null}
      destroyOnHidden
      title="Cài đặt"
    >
      <SettingsForm />
    </Modal>
  );
}

function SettingsForm() {
  const { choices } = useMeetingUi();
  const quality = useVideoQuality();
  const { audio, change } = useAudioProcessing();
  const { prefs, updatePrefs } = useCaptions();

  const changeAudio = (changes: Parameters<typeof change>[0]) =>
    change(changes).catch(() =>
      toast.error("Không đổi được cài đặt micrô"),
    );

  return (
    <div className="flex flex-col gap-4 pt-2">
      <DeviceField
        label="Micrô"
        kind="audioinput"
        onSelected={choices.setMicId}
      />
      <SwitchField
        label="Lọc tiếng ồn"
        checked={audio.noiseSuppression}
        onChange={(noiseSuppression) => changeAudio({ noiseSuppression })}
      />
      <SwitchField
        label="Khử tiếng vọng"
        checked={audio.echoCancellation}
        onChange={(echoCancellation) => changeAudio({ echoCancellation })}
      />
      {canChooseSpeaker && (
        <DeviceField
          label="Loa"
          kind="audiooutput"
          onSelected={choices.setSpeakerId}
        />
      )}
      <DeviceField
        label="Máy ảnh"
        kind="videoinput"
        onSelected={choices.setCameraId}
      />
      <Field label="Chất lượng video gửi đi">
        <Select
          aria-label="Chất lượng video gửi đi"
          value={quality.send}
          options={QUALITIES}
          onChange={(choice) =>
            quality
              .changeSend(choice)
              .catch(() => toast.error("Không đổi được chất lượng video"))
          }
        />
      </Field>
      <Field label="Chất lượng video nhận về">
        <Select
          aria-label="Chất lượng video nhận về"
          value={quality.receive}
          options={QUALITIES}
          onChange={quality.changeReceive}
        />
      </Field>
      <Field label="Ngôn ngữ bạn nói (cho phụ đề)">
        <Select
          aria-label="Ngôn ngữ bạn nói"
          value={prefs.lang}
          options={CAPTION_LANGS}
          onChange={(lang) => updatePrefs({ lang })}
        />
      </Field>
      <Field label="Cỡ chữ phụ đề">
        <Select
          aria-label="Cỡ chữ phụ đề"
          value={prefs.size}
          options={CAPTION_SIZES}
          onChange={(size) => updatePrefs({ size })}
        />
      </Field>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm">{label}</span>
      {children}
    </div>
  );
}

interface SwitchFieldProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function SwitchField({ label, checked, onChange }: SwitchFieldProps) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-sm">{label}</span>
      <Switch aria-label={label} checked={checked} onChange={onChange} />
    </div>
  );
}

interface DeviceFieldProps {
  label: string;
  kind: MediaDeviceKind;
  onSelected: (deviceId: string) => void;
}

function DeviceField({ label, kind, onSelected }: DeviceFieldProps) {
  const { devices, activeDeviceId, setActiveMediaDevice } =
    useMediaDeviceSelect({ kind });
  const selected =
    devices.find((device) => device.deviceId === activeDeviceId) ?? devices[0];

  return (
    <Field label={label}>
      <Select
        aria-label={label}
        disabled={!devices.length}
        placeholder="Không có thiết bị nào"
        value={selected?.deviceId}
        options={devices.map((device, index) => ({
          value: device.deviceId,
          label: device.label || `${label} ${index + 1}`,
        }))}
        onChange={(deviceId) => {
          setActiveMediaDevice(deviceId);
          onSelected(deviceId);
        }}
      />
    </Field>
  );
}

export default SettingsDialog;
