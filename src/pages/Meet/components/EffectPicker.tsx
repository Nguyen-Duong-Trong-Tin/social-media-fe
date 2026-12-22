import { Spin } from "antd";
import type { LocalVideoTrack } from "livekit-client";
import { Ban, Droplet, Droplets, ImagePlus } from "lucide-react";
import { useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { toast } from "react-toastify";

import type { DeviceChoices } from "../hooks/useDeviceChoices";
import {
  BLUR_EFFECTS,
  createUploadedEffect,
  getEffectImage,
  IMAGE_EFFECTS,
  NO_EFFECT,
} from "../utils/cameraEffects";
import type { CameraEffect } from "../utils/cameraEffects";
import CameraPreview from "./CameraPreview";

interface EffectPickerProps {
  /** Null while the camera is off. */
  track: LocalVideoTrack | null;
  isApplying: boolean;
  choices: DeviceChoices;
}

/** Preview and list of the camera effects, for the lobby and for the room. */
function EffectPicker({ track, isApplying, choices }: EffectPickerProps) {
  const { effect, setEffect } = choices;
  const [uploaded, setUploaded] = useState<CameraEffect | null>(
    effect.id === "upload" ? effect : null,
  );
  const input = useRef<HTMLInputElement>(null);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Choosing the same file again must also be a change
    event.target.value = "";
    if (!file) return;

    try {
      const newEffect = await createUploadedEffect(file);
      setUploaded(newEffect);
      setEffect(newEffect);
    } catch {
      toast.error("Không đọc được ảnh này, hãy chọn ảnh khác");
    }
  };

  const renderTile = (option: CameraEffect, icon?: ReactNode) => (
    <EffectTile
      key={option.id}
      effect={option}
      icon={icon}
      selected={option === effect}
      onSelect={() => setEffect(option)}
    />
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#202124] text-white">
        {track ? (
          <CameraPreview track={track} />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm">
            Bật máy ảnh để xem trước hiệu ứng
          </div>
        )}
        {isApplying && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <Spin />
          </div>
        )}
      </div>

      <Section title="Làm mờ">
        {renderTile(NO_EFFECT, <Ban size={22} />)}
        {renderTile(BLUR_EFFECTS[0], <Droplet size={22} />)}
        {renderTile(BLUR_EFFECTS[1], <Droplets size={22} />)}
      </Section>

      <Section title="Phông nền">
        {IMAGE_EFFECTS.map((option) => renderTile(option))}
        {uploaded && renderTile(uploaded)}
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex aspect-video cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-[#9aa0a6] text-[11px] leading-tight hover:bg-[#9aa0a6]/15"
        >
          <ImagePlus size={20} />
          Tải ảnh của bạn lên
        </button>
      </Section>
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label="Ảnh nền của bạn"
        className="hidden"
        onChange={handleFile}
      />
      <p className="m-0 text-xs text-[#80868b]">
        Ảnh bạn tải lên chỉ dùng trên máy này và không được gửi lên máy chủ.
      </p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mt-0 mb-2 text-sm font-medium">{title}</h3>
      <div className="grid grid-cols-3 gap-2">{children}</div>
    </section>
  );
}

interface EffectTileProps {
  effect: CameraEffect;
  icon?: ReactNode;
  selected: boolean;
  onSelect: () => void;
}

function EffectTile({ effect, icon, selected, onSelect }: EffectTileProps) {
  const image = getEffectImage(effect);

  return (
    <button
      type="button"
      aria-label={effect.label}
      aria-pressed={selected}
      title={effect.label}
      onClick={onSelect}
      className={`flex aspect-video cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-[#9aa0a6]/20 outline-offset-2 hover:bg-[#9aa0a6]/35 ${
        selected ? "outline-2 outline-[#1a73e8]" : ""
      }`}
    >
      {image ? (
        <img src={image} alt="" className="h-full w-full object-cover" />
      ) : (
        icon
      )}
    </button>
  );
}

export default EffectPicker;
