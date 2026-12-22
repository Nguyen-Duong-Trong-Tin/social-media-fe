import axios from "axios";
import { useCallback, useEffect, useRef } from "react";

import { sendTranscriptSegments } from "@/services/meetingApi";

import type { SpeechSegment } from "../../utils/speechRecognition";

const SEND_MS = 5000;
/** Limits of the backend. */
const MAX_SEGMENTS = 20;
const MAX_LENGTH = 1000;
/** What is kept while the connection is down. */
const MAX_WAITING = 200;

const canRetry = (error: unknown) => {
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  return !status || status === 429 || status >= 500;
};

/** Sends what I said to the transcript, a few times a minute. */
export function useTranscriptSender(code: string, isActive: boolean) {
  const waiting = useRef<SpeechSegment[]>([]);
  const isSending = useRef(false);
  const hasInterval = useRef(false);

  const flush = useCallback(async () => {
    if (isSending.current) return;
    isSending.current = true;
    try {
      while (waiting.current.length) {
        const batch = waiting.current.splice(0, MAX_SEGMENTS);
        try {
          await sendTranscriptSegments(
            code,
            batch.map(({ text, lang, spokenAt }) => ({
              text: text.slice(0, MAX_LENGTH),
              lang,
              spokenAt,
            })),
          );
        } catch (error) {
          if (canRetry(error)) {
            waiting.current = [...batch, ...waiting.current].slice(
              -MAX_WAITING,
            );
          }
          return;
        }
      }
    } finally {
      isSending.current = false;
    }
  }, [code]);

  useEffect(() => {
    if (!isActive) return;

    const interval = window.setInterval(flush, SEND_MS);
    hasInterval.current = true;
    return () => {
      hasInterval.current = false;
      window.clearInterval(interval);
      flush();
    };
  }, [isActive, flush]);

  return useCallback(
    (segment: SpeechSegment) => {
      waiting.current.push(segment);
      // The last words can come after the end. The backend still takes them for
      // a few seconds
      if (!hasInterval.current) flush();
    },
    [flush],
  );
}
