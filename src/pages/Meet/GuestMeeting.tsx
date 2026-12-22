import { Button, Spin } from "antd";
import axios from "axios";
import type { DisconnectReason, VideoCaptureOptions } from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { toast } from "react-toastify";

import { getLoginUrl } from "@/helpers/session";
import type {
  IGuestAdmission,
  IMeetingPublicInfo,
} from "@/interfaces/meeting.interface";
import {
  cancelGuestRequest,
  createGuestRequest,
  getGuestRequest,
  getMeetingPublicInfo,
} from "@/services/meetingApi";

import MessageScreen from "./components/MessageScreen";
import { useDeviceChoices } from "./hooks/useDeviceChoices";
import { usePrepareEffect } from "./hooks/usePrepareEffect";
import PostCallScreen from "./postcall/PostCallScreen";
import AskingScreen from "./prejoin/AskingScreen";
import GuestForm from "./prejoin/GuestForm";
import LobbyLayout from "./prejoin/LobbyLayout";
import MeetingRoom from "./room/MeetingRoom";
import {
  readGuestKey,
  readGuestName,
  saveGuestKey,
  toGuestJoin,
  toGuestMeeting,
} from "./utils/guest";
import {
  getMeetingErrorCode,
  getMeetingErrorMessage,
} from "./utils/meetingError";

const LOBBY_REFRESH_MS = 5000;
const ASKING_REFRESH_MS = 3000;

type View =
  | "loading"
  | "lobby"
  | "asking"
  | "denied"
  | "inCall"
  | "left"
  | "ended"
  | "invalid"
  | "error";

const isNotFound = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 404;

// Guests stay in their room: breakout rooms need an account
const refuseSwitch = async () => false;

/** The meeting page for people who are not logged in. They ask with a name, and poll for the answer. */
function GuestMeeting({ code }: { code: string }) {
  const choices = useDeviceChoices();
  const { setMutedOnEntry } = choices;
  const prepareEffect = usePrepareEffect(choices);
  const [view, setView] = useState<View>("loading");
  const [info, setInfo] = useState<IMeetingPublicInfo | null>(null);
  const [admission, setAdmission] = useState<Required<IGuestAdmission>>();
  const [effectProcessor, setEffectProcessor] =
    useState<VideoCaptureOptions["processor"]>();
  const [leftReason, setLeftReason] = useState<DisconnectReason>();
  const isEntering = useRef(false);

  const refresh = useCallback(async () => {
    setInfo(await getMeetingPublicInfo(code));
  }, [code]);

  const load = useCallback(async () => {
    try {
      await refresh();
      setView("lobby");
    } catch (error) {
      setView(isNotFound(error) ? "invalid" : "error");
    }
  }, [refresh]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (view !== "lobby") return;

    const interval = window.setInterval(
      () => refresh().catch(() => undefined),
      LOBBY_REFRESH_MS,
    );
    return () => window.clearInterval(interval);
  }, [view, refresh]);

  /** Follows the answer of the host. False when a new request is needed. */
  const follow = useCallback(
    async (answer: IGuestAdmission) => {
      if (answer.status === "PENDING") return true;
      if (answer.status !== "ADMITTED") return false;
      if (isEntering.current) return true;

      isEntering.current = true;
      const processor = await prepareEffect();
      setMutedOnEntry(answer.muteOnEntry ?? false);
      setEffectProcessor(processor ?? undefined);
      // Complete once admitted
      setAdmission(answer as Required<IGuestAdmission>);
      setView("inCall");
      isEntering.current = false;
      return true;
    },
    [prepareEffect, setMutedOnEntry],
  );

  const handleAsk = async (name: string) => {
    setView("asking");
    const oldKey = readGuestKey(code);
    if (oldKey) {
      // Reloading or leaving does not take the admission away
      const answer = await getGuestRequest(code, oldKey).catch(() => null);
      if (answer && (await follow(answer))) return;
      saveGuestKey(code, null);
    }
    try {
      const { guestKey } = await createGuestRequest(code, name);
      saveGuestKey(code, guestKey);
    } catch (error) {
      toast.error(
        getMeetingErrorCode(error) === "TOO_MANY_REQUESTS"
          ? "Bạn đã gửi quá nhiều yêu cầu, hãy thử lại sau ít phút"
          : getMeetingErrorMessage(error, "Không gửi được yêu cầu"),
      );
      await load();
    }
  };

  const askAgain = () => handleAsk(readGuestName());

  const cancel = useCallback(() => {
    const guestKey = readGuestKey(code);
    saveGuestKey(code, null);
    if (guestKey) cancelGuestRequest(code, guestKey).catch(() => undefined);
  }, [code]);

  useEffect(() => {
    if (view !== "asking") return;

    let ignore = false;
    const interval = window.setInterval(async () => {
      const guestKey = readGuestKey(code);
      if (!guestKey) return;
      try {
        const answer = await getGuestRequest(code, guestKey);
        if (!ignore && !(await follow(answer))) {
          saveGuestKey(code, null);
          setView("denied");
        }
      } catch (error) {
        const isOver =
          isNotFound(error) ||
          getMeetingErrorCode(error) === "MEETING_NOT_LIVE";
        if (!ignore && isOver) {
          saveGuestKey(code, null);
          setView("ended");
        }
      }
    }, ASKING_REFRESH_MS);
    return () => {
      ignore = true;
      window.clearInterval(interval);
    };
  }, [view, code, follow]);

  // Going to another page gives up the request
  const latestView = useRef(view);
  useEffect(() => {
    latestView.current = view;
  }, [view]);
  useEffect(
    () => () => {
      if (latestView.current === "asking") cancel();
    },
    [cancel],
  );

  const loginButton = (
    <Button type="primary" size="large" href={getLoginUrl()}>
      Đăng nhập
    </Button>
  );

  if (view === "invalid") {
    return (
      <MessageScreen
        title="Không tìm thấy cuộc họp"
        description="Hãy kiểm tra lại mã hoặc đường liên kết"
      >
        {loginButton}
      </MessageScreen>
    );
  }

  if (view === "error") {
    return (
      <MessageScreen
        title="Không mở được cuộc họp"
        description="Hãy kiểm tra kết nối mạng rồi thử lại"
      >
        <Button
          type="primary"
          size="large"
          onClick={() => {
            setView("loading");
            load();
          }}
        >
          Thử lại
        </Button>
      </MessageScreen>
    );
  }

  if (view === "ended") {
    return (
      <MessageScreen title="Cuộc họp đã kết thúc">{loginButton}</MessageScreen>
    );
  }

  if (view === "denied") {
    return (
      <MessageScreen title="Ai đó trong cuộc gọi đã từ chối yêu cầu của bạn">
        <Button size="large" onClick={askAgain}>
          Yêu cầu lại
        </Button>
        {loginButton}
      </MessageScreen>
    );
  }

  if (view === "left") {
    return (
      <PostCallScreen
        reason={leftReason}
        onRejoin={askAgain}
        onAsk={askAgain}
      />
    );
  }

  if (view === "inCall" && admission) {
    return (
      <MeetingRoom
        meeting={toGuestMeeting(code, info?.title ?? "Cuộc họp", admission)}
        join={toGuestJoin(admission)}
        breakout={null}
        choices={choices}
        effectProcessor={effectProcessor}
        isInstant={false}
        callees={[]}
        onSwitch={refuseSwitch}
        onLeft={(reason) => {
          setLeftReason(reason);
          setView("left");
        }}
      />
    );
  }

  if (!info || view === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Spin size="large" />
      </div>
    );
  }

  if (view === "lobby" && !info.allowGuests) {
    return <Navigate to={getLoginUrl()} replace />;
  }

  return (
    <LobbyLayout user={null} choices={choices}>
      {view === "asking" ? (
        <AskingScreen
          onCancel={() => {
            cancel();
            setView("lobby");
          }}
        />
      ) : (
        <GuestForm
          title={info.title ?? ""}
          live={info.live}
          onAsk={handleAsk}
        />
      )}
    </LobbyLayout>
  );
}

export default GuestMeeting;
