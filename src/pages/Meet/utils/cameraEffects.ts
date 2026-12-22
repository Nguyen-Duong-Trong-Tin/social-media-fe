import type {
  BackgroundProcessorWrapper,
  SwitchBackgroundProcessorOptions,
} from "@livekit/track-processors";
import type { LocalVideoTrack } from "livekit-client";

const EFFECT_KEY = "edumeet-camera-effect";
const MAX_UPLOAD_WIDTH = 1920;

export interface CameraEffect {
  id: string;
  label: string;
  /** Null for no effect. */
  options: SwitchBackgroundProcessorOptions | null;
}

export const NO_EFFECT: CameraEffect = {
  id: "none",
  label: "Không dùng hiệu ứng",
  options: null,
};

export const BLUR_EFFECTS: CameraEffect[] = [
  {
    id: "blur-light",
    label: "Làm mờ nhẹ",
    options: { mode: "background-blur", blurRadius: 5 },
  },
  {
    id: "blur-strong",
    label: "Làm mờ mạnh",
    options: { mode: "background-blur", blurRadius: 15 },
  },
];

export const IMAGE_EFFECTS: CameraEffect[] = [
  "Lớp học",
  "Giá sách",
  "Văn phòng",
  "Bãi biển",
  "Núi",
  "Sắc xanh",
].map((label, index) => ({
  id: `image-${index + 1}`,
  label,
  options: {
    mode: "virtual-background",
    imagePath: `/meet-backgrounds/${index + 1}.jpg`,
  },
}));

export const readSavedEffect = () => {
  const id = localStorage.getItem(EFFECT_KEY);
  return (
    [...BLUR_EFFECTS, ...IMAGE_EFFECTS].find((effect) => effect.id === id) ??
    NO_EFFECT
  );
};

/** An uploaded picture is not remembered: it exists only until the page is closed. */
export const saveEffect = (effect: CameraEffect) => {
  if (effect.id !== "upload") localStorage.setItem(EFFECT_KEY, effect.id);
};

export const getEffectImage = ({ options }: CameraEffect) =>
  options?.mode === "virtual-background" ? options.imagePath : null;

/** The picture stays in the browser. Rejects when the file is not a picture. */
export const createUploadedEffect = async (
  file: File,
): Promise<CameraEffect> => {
  const picture = await createImageBitmap(file);
  // Photos from a phone are larger than some graphics cards can take
  const scale = Math.min(1, MAX_UPLOAD_WIDTH / picture.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas
    .getContext("2d")
    ?.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (result) =>
        result ? resolve(result) : reject(new Error("Cannot read the picture")),
      "image/jpeg",
      0.9,
    ),
  );
  return {
    id: "upload",
    label: "Ảnh của bạn",
    // Never revoked: the processor reads it again each time the camera starts
    options: {
      mode: "virtual-background",
      imagePath: URL.createObjectURL(blob),
    },
  };
};

type Library = typeof import("@livekit/track-processors");
let library: Promise<Library> | null = null;

// Large, and many people never use an effect
const loadLibrary = () => {
  library ??= import("@livekit/track-processors").catch((error) => {
    library = null;
    throw error;
  });
  return library;
};

export const supportsCameraEffects = async () =>
  (await loadLibrary()).supportsBackgroundProcessors();

/** Undefined when there is nothing to do: no effect, or a browser that cannot. */
export const createEffectProcessor = async ({ options }: CameraEffect) => {
  if (!options) return undefined;

  const { BackgroundProcessor, supportsBackgroundProcessors } =
    await loadLibrary();
  return supportsBackgroundProcessors()
    ? BackgroundProcessor(options)
    : undefined;
};

/** Changes the effect of a camera that is on. */
export const applyEffect = async (
  track: LocalVideoTrack,
  effect: CameraEffect,
) => {
  const current = track.getProcessor() as
    | BackgroundProcessorWrapper
    | undefined;

  if (!effect.options) {
    if (current) await track.stopProcessor();
    return;
  }
  // Changing the running one shows no unprocessed picture in between
  if (current) {
    await current.switchTo(effect.options);
    return;
  }
  const processor = await createEffectProcessor(effect);
  if (processor && track.mediaStreamTrack.readyState === "live") {
    await track.setProcessor(processor);
  }
};
