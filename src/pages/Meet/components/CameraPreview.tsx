import type { LocalVideoTrack } from "livekit-client";
import { useEffect, useRef } from "react";

/** My own camera, mirrored. */
function CameraPreview({ track }: { track: LocalVideoTrack }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    track.attach(element);
    return () => {
      track.detach(element);
    };
  }, [track]);

  return (
    <video
      ref={ref}
      muted
      playsInline
      className="h-full w-full -scale-x-100 object-cover"
    />
  );
}

export default CameraPreview;
