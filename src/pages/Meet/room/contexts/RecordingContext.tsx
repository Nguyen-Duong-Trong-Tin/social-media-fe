import { useRoomContext } from "@livekit/components-react";
import { Modal } from "antd";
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

import { startRecording, stopRecording } from "@/services/meetingApi";

import { getMeetingErrorMessage } from "../../utils/meetingError";
import { useMeetingRoomState } from "../hooks/useMeetingRoomState";
import { useMeetingUi } from "../MeetingUiContext";

interface RecordingValue {
  isRecording: boolean;
  recordingId: number | null;
  /** A request to start or stop is on its way. */
  isBusy: boolean;
  start: () => Promise<void>;
  stop: () => Promise<void>;
}

const RecordingContext = createContext<RecordingValue | undefined>(undefined);

/** Recording state of the room. Asks everyone but the person who started it for consent. */
export function RecordingProvider({ children }: { children: ReactNode }) {
  const room = useRoomContext();
  const { code } = useMeetingUi();
  const {
    recording: { active, recordingId },
  } = useMeetingRoomState();
  const [isBusy, setIsBusy] = useState(false);
  const [acceptedId, setAcceptedId] = useState<number | null>(null);
  // The room learns about the recording before the request that started it is answered
  const [isStarting, setIsStarting] = useState(false);

  const start = useCallback(async () => {
    setIsBusy(true);
    setIsStarting(true);
    try {
      const { id } = await startRecording(code);
      setAcceptedId(id);
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không bắt đầu ghi được"));
    } finally {
      setIsStarting(false);
      setIsBusy(false);
    }
  }, [code]);

  const stop = useCallback(async () => {
    setIsBusy(true);
    try {
      await stopRecording(code);
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không dừng ghi được"));
    } finally {
      setIsBusy(false);
    }
  }, [code]);

  const wasActiveRef = useRef(active);
  useEffect(() => {
    if (wasActiveRef.current && !active) {
      toast.info("Đã dừng ghi. Bản ghi sẽ sẵn sàng sau ít phút", {
        toastId: "recording-stopped",
      });
    }
    wasActiveRef.current = active;
  }, [active]);

  const mustAsk =
    active &&
    recordingId !== null &&
    recordingId !== acceptedId &&
    !isStarting;

  const value = useMemo(
    () => ({ isRecording: active, recordingId, isBusy, start, stop }),
    [active, recordingId, isBusy, start, stop],
  );

  return (
    <RecordingContext.Provider value={value}>
      {children}
      <Modal
        open={mustAsk}
        title="Cuộc họp này đang được ghi lại"
        closable={false}
        maskClosable={false}
        keyboard={false}
        okText="Đã hiểu"
        cancelText="Rời khỏi cuộc họp"
        onOk={() => setAcceptedId(recordingId)}
        onCancel={() => room.disconnect()}
      >
        Người tổ chức đã bắt đầu ghi. Nếu tiếp tục, bạn đồng ý được ghi lại.
      </Modal>
    </RecordingContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useRecording = () => {
  const context = useContext(RecordingContext);
  if (!context) {
    throw new Error("useRecording must be used within RecordingProvider");
  }
  return context;
};
