import { useEffect, useRef } from "react";

import { SpeechListener } from "../../utils/speechRecognition";
import type { SpeechSegment } from "../../utils/speechRecognition";

interface SpeechCaptionsOptions {
  enabled: boolean;
  lang: string;
  onSegment: (segment: SpeechSegment) => void;
  onRefused: () => void;
}

/** Turns what I say into text while enabled. */
export function useSpeechCaptions({
  enabled,
  lang,
  onSegment,
  onRefused,
}: SpeechCaptionsOptions) {
  const listener = useRef<SpeechListener | null>(null);
  // The listener outlives many renders, and must call the latest of these
  const callbacks = useRef({ onSegment, onRefused });
  useEffect(() => {
    callbacks.current = { onSegment, onRefused };
  });

  useEffect(() => {
    if (!enabled) return;

    // Only one can listen at a time, and the last one may still be finishing
    listener.current?.dispose();
    const current = new SpeechListener({
      lang,
      onSegment: (segment) => callbacks.current.onSegment(segment),
      onRefused: () => callbacks.current.onRefused(),
    });
    listener.current = current;
    return () => current.stop();
  }, [enabled, lang]);

  useEffect(() => () => listener.current?.dispose(), []);
}
