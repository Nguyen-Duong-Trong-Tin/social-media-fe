import { useTrackVolume } from "@livekit/components-react";
import { Alert, Modal, Select, Tooltip } from "antd";
import type { LocalAudioTrack } from "livekit-client";
import {
  Mic,
  MicOff,
  Sparkles,
  Video,
  VideoOff,
  Volume2,
} from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import CameraPreview from "../components/CameraPreview";
import EffectPicker from "../components/EffectPicker";
import {
  EFFECTS_UNSUPPORTED,
  useCameraEffect,
  useEffectsSupport,
} from "../hooks/useCameraEffect";
import { canChooseSpeaker } from "../hooks/useDeviceChoices";
import type { DeviceChoices } from "../hooks/useDeviceChoices";
import { useDevices } from "../hooks/useDevices";
import { useCameraPreview, useMicPreview } from "../hooks/usePreviewTrack";
import { getDeviceErrorMessage } from "../utils/deviceError";

interface PreviewPanelProps {
  userName: string;
  choices: DeviceChoices;
}

/** Camera preview with the device settings, shown before entering the room. */
function PreviewPanel({ userName, choices }: PreviewPanelProps) {
  const mic = useMicPreview(choices.micEnabled, choices.micId);
  const camera = useCameraPreview(choices.cameraEnabled, choices.cameraId);
  const isApplying = useCameraEffect(camera.track, choices.effect);
  const canUseEffects = useEffectsSupport();
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const { mics, cameras, speakers } = useDevices(mic.track ?? camera.track);

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#202124] text-white">
        {camera.track ? (
          <CameraPreview track={camera.track} />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-xl">
            {!choices.cameraEnabled
              ? "Máy ảnh đang tắt"
              : camera.error
                ? "Không mở được máy ảnh"
                : "Đang mở máy ảnh…"}
          </div>
        )}

        <span className="absolute top-3 left-4 max-w-[80%] truncate text-sm font-medium [text-shadow:0_1px_2px_rgba(0,0,0,.6)]">
          {userName}
        </span>

        <div className="absolute inset-x-0 bottom-4 flex justify-center gap-4">
          <RoundButton
            label={choices.micEnabled ? "Tắt micrô" : "Bật micrô"}
            off={!choices.micEnabled}
            onClick={() => choices.setMicEnabled(!choices.micEnabled)}
          >
            {choices.micEnabled ? <Mic /> : <MicOff />}
          </RoundButton>
          <RoundButton
            label={choices.cameraEnabled ? "Tắt máy ảnh" : "Bật máy ảnh"}
            off={!choices.cameraEnabled}
            onClick={() => choices.setCameraEnabled(!choices.cameraEnabled)}
          >
            {choices.cameraEnabled ? <Video /> : <VideoOff />}
          </RoundButton>
        </div>
        <div className="absolute right-4 bottom-4">
          <RoundButton
            label={canUseEffects === false ? EFFECTS_UNSUPPORTED : "Hiệu ứng"}
            disabled={!canUseEffects}
            onClick={() => setIsPickerOpen(true)}
          >
            <Sparkles />
          </RoundButton>
        </div>
      </div>

      <Modal
        open={isPickerOpen}
        onCancel={() => setIsPickerOpen(false)}
        footer={null}
        destroyOnHidden
        title="Hiệu ứng"
      >
        <EffectPicker
          track={camera.track}
          isApplying={isApplying}
          choices={choices}
        />
      </Modal>

      <VolumeMeter track={mic.track} />

      {mic.error && (
        <Alert
          type="warning"
          showIcon
          title={getDeviceErrorMessage(mic.error, "micrô")}
        />
      )}
      {camera.error && (
        <Alert
          type="warning"
          showIcon
          title={getDeviceErrorMessage(camera.error, "máy ảnh")}
        />
      )}

      <div className="flex flex-wrap gap-2">
        <DeviceSelect
          label="Micrô"
          icon={<Mic size={16} />}
          devices={mics}
          value={choices.micId}
          onChange={choices.setMicId}
        />
        {canChooseSpeaker && (
          <DeviceSelect
            label="Loa"
            icon={<Volume2 size={16} />}
            devices={speakers}
            value={choices.speakerId}
            onChange={choices.setSpeakerId}
          />
        )}
        <DeviceSelect
          label="Máy ảnh"
          icon={<Video size={16} />}
          devices={cameras}
          value={choices.cameraId}
          onChange={choices.setCameraId}
        />
      </div>
    </div>
  );
}

function VolumeMeter({ track }: { track: LocalAudioTrack | null }) {
  const volume = useTrackVolume(track ?? undefined);

  return (
    <div className="flex items-center gap-3 text-[#5f6368]">
      {track ? <Mic size={18} /> : <MicOff size={18} />}
      <div
        role="meter"
        aria-label="Âm lượng micrô"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(volume * 100)}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#e8eaed]"
      >
        <div
          className="h-full rounded-full bg-[#1a73e8] transition-[width] duration-75"
          style={{ width: `${track ? Math.min(100, volume * 160) : 0}%` }}
        />
      </div>
    </div>
  );
}

interface RoundButtonProps {
  label: string;
  off?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
}

function RoundButton({
  label,
  off,
  disabled,
  onClick,
  children,
}: RoundButtonProps) {
  return (
    <Tooltip title={label}>
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        className={`flex size-14 items-center justify-center rounded-full border transition-colors ${
          off
            ? "border-[#ea4335] bg-[#ea4335] hover:bg-[#d93025]"
            : "border-white/70 bg-black/20 hover:bg-white/20"
        } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
      >
        {children}
      </button>
    </Tooltip>
  );
}

interface DeviceSelectProps {
  label: string;
  icon: ReactNode;
  devices: MediaDeviceInfo[];
  value: string;
  onChange: (deviceId: string) => void;
}

function DeviceSelect({
  label,
  icon,
  devices,
  value,
  onChange,
}: DeviceSelectProps) {
  // The saved device may be unplugged; the browser then uses the first one
  const selected =
    devices.find((device) => device.deviceId === value) ?? devices[0];

  return (
    <Select
      aria-label={label}
      className="min-w-36 flex-1"
      prefix={icon}
      disabled={!devices.length}
      placeholder={label}
      value={selected?.deviceId}
      onChange={onChange}
      options={devices.map((device, index) => ({
        value: device.deviceId,
        label: device.label || `${label} ${index + 1}`,
      }))}
    />
  );
}

export default PreviewPanel;
