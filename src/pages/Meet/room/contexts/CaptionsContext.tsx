import { useRoomContext } from "@livekit/components-react";
import { RoomEvent } from "livekit-client";
import type { Participant, RemoteParticipant } from "livekit-client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { toast } from "react-toastify";

import {
  setCaptions,
  startTranscript,
  stopTranscript,
} from "@/services/meetingApi";

import { getMeetingErrorMessage } from "../../utils/meetingError";
import { decodeData, encodeData } from "../../utils/roomData";
import { parseParticipantMeta } from "../../utils/roomMetadata";
import { canRecognizeSpeech } from "../../utils/speechRecognition";
import type { SpeechSegment } from "../../utils/speechRecognition";
import { useMeetingRoomState } from "../hooks/useMeetingRoomState";
import { useIsMicOn } from "../hooks/useParticipantState";
import { useSpeechCaptions } from "../hooks/useSpeechCaptions";
import { useTranscriptSender } from "../hooks/useTranscriptSender";
import { useMeetingUi } from "../MeetingUiContext";
import { readCaptionPrefs, saveCaptionPrefs } from "./captionPrefs";
import type { CaptionPrefs } from "./captionPrefs";

const CAPTION_TOPIC = "caption";
const NOTICE_KEY = "edumeet-speech-notice";
const MAX_LINES = 3;
const MAX_LENGTH = 1000;
const SEND_INTERVAL_MS = 200;
const VISIBLE_MS = 4000;
const FADE_MS = 500;
/** Words said before the transcript stopped can become final a moment later. */
const LATE_MS = 5000;

export const PRIVACY_NOTICE =
  "Phụ đề dùng dịch vụ nhận dạng giọng nói của trình duyệt (âm thanh có thể được gửi tới nhà cung cấp trình duyệt).";
export const NO_SPEECH_NOTICE =
  "Trình duyệt của bạn không hỗ trợ nhận dạng giọng nói. Lời bạn nói sẽ không có phụ đề.";

export interface CaptionLine {
  /** Unique in the room. */
  key: string;
  name: string;
  text: string;
  isFinal: boolean;
  isFading: boolean;
  updatedAt: number;
}

interface CaptionsValue {
  /** Captions are on for the room. */
  isActive: boolean;
  /** I want to see them. */
  isShown: boolean;
  toggleShown: () => void;
  /** Turns them on or off for everyone. */
  setActive: (active: boolean) => Promise<void>;
  isTranscribing: boolean;
  setTranscribing: (active: boolean) => Promise<void>;
  /** A request is on its way. */
  isBusy: boolean;
  lines: CaptionLine[];
  prefs: CaptionPrefs;
  updatePrefs: (changes: Partial<CaptionPrefs>) => void;
}

const CaptionsContext = createContext<CaptionsValue | undefined>(undefined);

/** Shows the captions of everyone, and makes those of what I say. */
export function CaptionsProvider({ children }: { children: ReactNode }) {
  const room = useRoomContext();
  const { code, isGuest } = useMeetingUi();
  const {
    captions: { active: isActive },
    transcript: { active: isTranscribing },
  } = useMeetingRoomState();
  // The transcript belongs to accounts, so what guests say is not in it
  const isTranscribed = isTranscribing && !isGuest;
  const isMicOn = useIsMicOn(room.localParticipant);
  const [isShown, setIsShown] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isRefused, setIsRefused] = useState(false);
  const [prefs, setPrefs] = useState(readCaptionPrefs);
  const [lines, setLines] = useState<CaptionLine[]>([]);

  const showLine = useCallback(
    (
      participant: Participant,
      { id, text, isFinal }: Pick<SpeechSegment, "id" | "text" | "isFinal">,
    ) => {
      const key = `${participant.identity}/${id}`;
      const line: CaptionLine = {
        key,
        // The name comes from the participant: the payload could claim to be anyone
        name: participant.isLocal
          ? "Bạn"
          : parseParticipantMeta(participant.metadata, participant.name)
              .fullName,
        text,
        isFinal,
        isFading: false,
        updatedAt: Date.now(),
      };
      setLines((old) => {
        const previous = old.find((item) => item.key === key);
        if (!previous) return [...old, line].slice(-MAX_LINES);
        // Unfinished text can be overtaken by the final one
        if (previous.isFinal && !isFinal) return old;
        return old.map((item) => (item === previous ? line : item));
      });
    },
    [],
  );

  useEffect(() => {
    const handleData = (
      payload: Uint8Array,
      participant?: RemoteParticipant,
      _kind?: unknown,
      topic?: string,
    ) => {
      if (topic !== CAPTION_TOPIC || !participant) return;

      const data = decodeData<Record<string, unknown>>(payload);
      if (
        typeof data?.segmentId !== "string" ||
        typeof data.text !== "string" ||
        !data.text
      ) {
        return;
      }
      showLine(participant, {
        id: data.segmentId,
        text: data.text.slice(0, MAX_LENGTH),
        isFinal: data.isFinal === true,
      });
    };
    room.on(RoomEvent.DataReceived, handleData);
    return () => {
      room.off(RoomEvent.DataReceived, handleData);
    };
  }, [room, showLine]);

  const hasLines = lines.length > 0;
  useEffect(() => {
    if (!hasLines) return;
    const interval = window.setInterval(() => {
      const now = Date.now();
      setLines((old) =>
        old
          .filter(({ updatedAt }) => now - updatedAt < VISIBLE_MS + FADE_MS)
          .map((line) =>
            !line.isFading && now - line.updatedAt >= VISIBLE_MS
              ? { ...line, isFading: true }
              : line,
          ),
      );
    }, FADE_MS / 2);
    return () => window.clearInterval(interval);
  }, [hasLines]);

  const sendToTranscript = useTranscriptSender(code, isTranscribed);
  const stoppedAt = useRef(0);
  const lastSent = useRef({ id: "", at: 0 });

  const handleSegment = (segment: SpeechSegment) => {
    const { id, text, isFinal, lang } = segment;
    const now = Date.now();
    const isLate =
      !isGuest &&
      segment.spokenAt <= stoppedAt.current &&
      now - stoppedAt.current < LATE_MS;
    if (isFinal && (isTranscribed || isLate)) sendToTranscript(segment);
    if (!isActive) return;

    showLine(room.localParticipant, segment);
    // The text changes many times a second while someone speaks
    const { id: lastId, at } = lastSent.current;
    if (!isFinal && lastId === id && now - at < SEND_INTERVAL_MS) return;
    lastSent.current = { id, at: now };

    const { userId, fullName } = parseParticipantMeta(
      room.localParticipant.metadata,
      room.localParticipant.name,
    );
    room.localParticipant
      .publishData(
        encodeData({
          segmentId: id,
          userId,
          fullName,
          text: text.slice(0, MAX_LENGTH),
          isFinal,
          lang,
          sentAt: now,
        }),
        { reliable: isFinal, topic: CAPTION_TOPIC },
      )
      .catch(() => undefined);
  };

  const isNeeded = isActive || isTranscribed;
  useSpeechCaptions({
    enabled: isNeeded && isMicOn && !isRefused,
    lang: prefs.lang,
    onSegment: handleSegment,
    onRefused: () => {
      setIsRefused(true);
      toast.warn(
        "Trình duyệt không cho phép nhận dạng giọng nói. Lời bạn nói sẽ không có phụ đề.",
        { toastId: "speech-refused" },
      );
    },
  });

  useEffect(() => {
    if (!isNeeded) return;
    if (!canRecognizeSpeech) {
      toast.warn(NO_SPEECH_NOTICE, { toastId: "no-speech", autoClose: 8000 });
    } else if (isMicOn && !localStorage.getItem(NOTICE_KEY)) {
      localStorage.setItem(NOTICE_KEY, "1");
      toast.info(PRIVACY_NOTICE, { toastId: "speech", autoClose: 10000 });
    }
  }, [isNeeded, isMicOn]);

  const wasTranscribing = useRef(false);
  useEffect(() => {
    if (isTranscribing) {
      toast.info("Cuộc họp đang được chép lời", { toastId: "transcript" });
    } else if (wasTranscribing.current) {
      stoppedAt.current = Date.now();
      toast.info("Đã dừng chép lời", { toastId: "transcript-stopped" });
    }
    wasTranscribing.current = isTranscribing;
  }, [isTranscribing]);

  const run = useCallback(async (action: () => Promise<unknown>) => {
    setIsBusy(true);
    try {
      await action();
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không thực hiện được"));
    } finally {
      setIsBusy(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      isActive,
      isShown,
      toggleShown: () => {
        // Shown but turned off by the host: the user wants them on again
        const mustShow = !(isShown && isActive);
        setIsShown(mustShow);
        if (!mustShow || isActive) return;
        if (isGuest) {
          toast.info("Phụ đề sẽ hiện khi có người bật cho cả cuộc họp", {
            toastId: "guest-captions",
          });
        } else {
          run(() => setCaptions(code, true));
        }
      },
      setActive: (active: boolean) => run(() => setCaptions(code, active)),
      isTranscribing,
      setTranscribing: (active: boolean) =>
        run(() => (active ? startTranscript(code) : stopTranscript(code))),
      isBusy,
      lines,
      prefs,
      updatePrefs: (changes: Partial<CaptionPrefs>) => {
        const newPrefs = { ...prefs, ...changes };
        saveCaptionPrefs(newPrefs);
        setPrefs(newPrefs);
      },
    }),
    [
      isActive,
      isShown,
      isTranscribing,
      isBusy,
      lines,
      prefs,
      code,
      isGuest,
      run,
    ],
  );

  return (
    <CaptionsContext.Provider value={value}>
      {children}
    </CaptionsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCaptions = () => {
  const context = useContext(CaptionsContext);
  if (!context) {
    throw new Error("useCaptions must be used within CaptionsProvider");
  }
  return context;
};
