import { Button, ConfigProvider, Spin } from "antd";
import axios from "axios";
import { DisconnectReason } from "livekit-client";
import type { VideoCaptureOptions } from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { toast } from "react-toastify";

import { useAuth } from "@/contexts/AuthContext";
import { getCookie } from "@/helpers/cookies";
import { getLoginUrl } from "@/helpers/session";
import { useMeetingEvent } from "@/hooks/useMeetingEvent";
import type { CallState } from "@/hooks/useStartCall";
import type {
  IBreakoutTarget,
  ICallee,
  IMeetingDetail,
  IMeetingJoin,
  MeetingJoinMode,
} from "@/interfaces/meeting.interface";
import {
  cancelJoinRequest,
  createJoinRequest,
  getMeeting,
  getMyJoinRequest,
  joinBreakout,
  joinMeeting,
} from "@/services/meetingApi";

import MessageScreen from "./components/MessageScreen";
import { EFFECT_ERROR } from "./hooks/useCameraEffect";
import { useDeviceChoices } from "./hooks/useDeviceChoices";
import PostCallScreen from "./postcall/PostCallScreen";
import AskingScreen from "./prejoin/AskingScreen";
import LobbyLayout from "./prejoin/LobbyLayout";
import PreJoinScreen from "./prejoin/PreJoinScreen";
import type { MediaState, SwitchRoom } from "./room/contexts/BreakoutContext";
import MeetingRoom from "./room/MeetingRoom";
import { createEffectProcessor } from "./utils/cameraEffects";
import { normalizeMeetingCode } from "./utils/meetingCode";
import {
  getMeetingErrorCode,
  getMeetingErrorMessage,
} from "./utils/meetingError";

const LOBBY_REFRESH_MS = 5000;
const ASKING_REFRESH_MS = 3000;

/** The host not being there and the host refusing are join modes of the lobby. */
type View =
  | "loading"
  | "lobby"
  | "asking"
  | "askDenied"
  | "joining"
  | "inCall"
  | "left"
  | "ended"
  | "invalid"
  | "error";

/** Join mode the backend answers with when it refuses to let the user in. */
const JOIN_MODE_BY_ERROR: Record<string, MeetingJoinMode> = {
  ASK_TO_JOIN: "ASK",
  WAIT_FOR_HOST: "WAIT_FOR_HOST",
  MEETING_NOT_LIVE: "WAIT_FOR_HOST",
  ACCESS_DENIED: "DENIED",
};

/**
 * People to call after entering. A link alone calls nobody, or anyone could make the user call others by sending it.
 */
const readCallees = (ring: string | null, state: unknown): ICallee[] => {
  const ids = ring?.split(",").map(Number) ?? [];
  const callees = (state as CallState | null)?.callees ?? [];
  return callees.filter(({ id }) => ids.includes(id));
};

const isNotFound = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 404;

function MeetingPage() {
  const { code: rawCode = "" } = useParams();
  const [searchParams] = useSearchParams();
  const code = normalizeMeetingCode(rawCode);

  if (!getCookie("accessToken")) {
    return <Navigate to={getLoginUrl()} replace />;
  }
  if (!code) {
    return <InvalidMeeting />;
  }
  if (code !== rawCode) {
    return <Navigate to={`/meet/${code}?${searchParams}`} replace />;
  }
  return (
    <ConfigProvider theme={{ token: { colorPrimary: "#1a73e8" } }}>
      {/* The key starts over when the user goes from one meeting to another */}
      <Meeting key={code} code={code} />
    </ConfigProvider>
  );
}

function InvalidMeeting() {
  const navigate = useNavigate();

  return (
    <MessageScreen
      title="Không tìm thấy cuộc họp"
      description="Hãy kiểm tra lại mã hoặc đường liên kết"
    >
      <Button type="primary" size="large" onClick={() => navigate("/meet")}>
        Quay lại màn hình chính
      </Button>
    </MessageScreen>
  );
}

function Meeting({ code }: { code: string }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { state: locationState } = useLocation();
  const { currentUser } = useAuth();
  const choices = useDeviceChoices();
  const { setMutedOnEntry, setCameraEnabled, effect } = choices;

  const [view, setView] = useState<View>("loading");
  const [meeting, setMeeting] = useState<IMeetingDetail | null>(null);
  const [join, setJoin] = useState<IMeetingJoin | null>(null);
  const [breakout, setBreakout] = useState<IBreakoutTarget | null>(null);
  const [media, setMedia] = useState<MediaState>();
  const [effectProcessor, setEffectProcessor] =
    useState<VideoCaptureOptions["processor"]>();
  const [isInstant, setIsInstant] = useState(false);
  const [callees, setCallees] = useState(() =>
    readCallees(searchParams.get("ring"), locationState),
  );
  const [skipLobby, setSkipLobby] = useState(
    () => searchParams.has("instant") || searchParams.has("autojoin"),
  );
  const [leftReason, setLeftReason] = useState<DisconnectReason>();
  const isJoining = useRef(false);
  /** Disconnections of the rooms before it are not the user leaving. */
  const latestJoin = useRef<IMeetingJoin | null>(null);

  const joinMode = meeting?.joinMode;
  const title = meeting?.title;

  useEffect(() => {
    if (!title) return;

    const previousTitle = document.title;
    document.title = `${title} – EduMeet`;
    return () => {
      document.title = previousTitle;
    };
  }, [title]);

  const load = useCallback(async () => {
    try {
      const loaded = await getMeeting(code);
      setMeeting(loaded);
      setMutedOnEntry(loaded.muteOnEntry);
      setView("lobby");
    } catch (error) {
      setView(isNotFound(error) ? "invalid" : "error");
    }
    // setMutedOnEntry is a state setter
  }, [code, setMutedOnEntry]);

  /** Updates the lobby in the background; a failure is retried by the next one. */
  const refresh = useCallback(async () => {
    try {
      const loaded = await getMeeting(code);
      setMeeting(loaded);
      return loaded;
    } catch (error) {
      if (isNotFound(error)) setView("ended");
      return null;
    }
  }, [code]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRefused = useCallback((error: unknown) => {
    setSkipLobby(false);
    if (isNotFound(error)) {
      setView("ended");
      return;
    }

    const newJoinMode = JOIN_MODE_BY_ERROR[getMeetingErrorCode(error)];
    if (newJoinMode) {
      setMeeting((old) => old && { ...old, joinMode: newJoinMode });
    } else {
      toast.error(
        getMeetingErrorMessage(error, "Không vào được cuộc họp, hãy thử lại"),
      );
    }
    setView("lobby");
  }, []);

  const prepareEffect = useCallback(
    () =>
      createEffectProcessor(effect).catch(() => {
        // Entering with the background in plain view is worse than without the camera
        toast.error(`${EFFECT_ERROR} nên máy ảnh đang tắt`);
        setCameraEnabled(false);
        return null;
      }),
    // setCameraEnabled only saves the choice
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [effect],
  );

  const handleJoin = useCallback(async () => {
    // An approval can arrive from the event and from the polling at the same time
    if (isJoining.current) return;

    isJoining.current = true;
    setView("joining");
    try {
      const [newJoin, processor] = await Promise.all([
        joinMeeting(code),
        prepareEffect(),
      ]);
      latestJoin.current = newJoin;
      setJoin(newJoin);
      setBreakout(null);
      setMedia(undefined);
      setEffectProcessor(processor ?? undefined);
      setView("inCall");
    } catch (error) {
      handleRefused(error);
    } finally {
      isJoining.current = false;
    }
  }, [code, prepareEffect, handleRefused]);

  const handleSwitch = useCallback<SwitchRoom>(
    async (target, newMedia) => {
      if (isJoining.current) return false;

      isJoining.current = true;
      try {
        // The user stays in the old room until the new one can be entered
        const [newJoin, newMeeting, processor] = await Promise.all([
          target ? joinBreakout(code, target.id) : joinMeeting(code),
          getMeeting(code),
          prepareEffect(),
        ]);
        latestJoin.current = newJoin;
        setJoin(newJoin);
        setMeeting(newMeeting);
        setBreakout(target);
        setMedia(
          newMedia &&
            (processor === null ? { ...newMedia, camera: false } : newMedia),
        );
        setEffectProcessor(processor ?? undefined);
        setIsInstant(false);
        setCallees([]);
        return true;
      } catch (error) {
        toast.error(getMeetingErrorMessage(error, "Không chuyển phòng được"));
        return false;
      } finally {
        isJoining.current = false;
      }
    },
    [code, prepareEffect],
  );

  const showLeft = (reason?: DisconnectReason) => {
    setLeftReason(reason);
    setIsInstant(false);
    setCallees([]);
    setSkipLobby(false);
    setView("left");
  };

  const handleLeft = async (reason?: DisconnectReason) => {
    if (latestJoin.current !== join) return;

    // A closed breakout room is not the end of the meeting. Joining without asking would start a new one.
    if (breakout && reason === DisconnectReason.ROOM_DELETED) {
      const loaded = await refresh();
      if (loaded?.live && (await handleSwitch(null))) return;
      // Somewhere else already, or on the way there
      if (latestJoin.current !== join || isJoining.current) return;
    }
    showLeft(reason);
  };

  const handleAsk = async () => {
    setView("asking");
    try {
      const request = await createJoinRequest(code);
      if (request.status === "ADMITTED") await handleJoin();
    } catch (error) {
      handleRefused(error);
    }
  };

  const handleCancelAsk = () => {
    setView("lobby");
    cancelJoinRequest(code).catch(() => undefined);
  };

  // ?instant=1 and ?autojoin=1 skip the lobby, once
  useEffect(() => {
    if (view !== "lobby" && view !== "inCall") return;

    const instant = searchParams.has("instant");
    if (!instant && !searchParams.has("autojoin")) return;

    const rest = new URLSearchParams(searchParams);
    rest.delete("instant");
    rest.delete("autojoin");
    rest.delete("ring");
    setSearchParams(rest, { replace: true });

    if (view === "lobby" && joinMode === "DIRECT") {
      setIsInstant(instant);
      handleJoin();
    } else {
      setSkipLobby(false);
    }
  }, [view, joinMode, searchParams, setSearchParams, handleJoin]);

  useEffect(() => {
    if (view !== "lobby") return;

    const interval = window.setInterval(refresh, LOBBY_REFRESH_MS);
    return () => window.clearInterval(interval);
  }, [view, refresh]);

  // The events below are faster, but they are lost while the connection is down
  useEffect(() => {
    if (view !== "asking") return;

    let ignore = false;
    const check = async () => {
      const request = await getMyJoinRequest(code).catch(() => undefined);
      if (ignore || request === undefined) return;

      if (request?.status === "ADMITTED") {
        handleJoin();
      } else if (request && request.status !== "PENDING") {
        setView("askDenied");
      } else if (!request) {
        // Requests belong to one session: this one is over, or was never created
        const loaded = await refresh();
        if (!ignore && loaded && !loaded.live) setView("ended");
      }
    };
    const interval = window.setInterval(check, ASKING_REFRESH_MS);
    return () => {
      ignore = true;
      window.clearInterval(interval);
    };
  }, [view, code, handleJoin, refresh]);

  // Going to another page gives up the request
  const latestView = useRef(view);
  useEffect(() => {
    latestView.current = view;
  }, [view]);
  useEffect(
    () => () => {
      if (latestView.current === "asking") {
        cancelJoinRequest(code).catch(() => undefined);
      }
    },
    [code],
  );

  useMeetingEvent(
    [
      "MEETING_STARTED",
      "JOIN_REQUEST_APPROVED",
      "JOIN_REQUEST_DENIED",
      "MEETING_ENDED",
    ],
    (event) => {
      if (event.meetingCode !== code) return;

      if (event.type === "MEETING_STARTED") {
        if (view === "lobby") refresh();
        return;
      }
      if (view !== "asking") return;

      if (event.type === "JOIN_REQUEST_APPROVED") handleJoin();
      if (event.type === "JOIN_REQUEST_DENIED") setView("askDenied");
      if (event.type === "MEETING_ENDED") setView("ended");
    },
  );

  const goHome = () => navigate("/meet");

  if (view === "invalid") return <InvalidMeeting />;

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
        <Button size="large" onClick={goHome}>
          Quay lại màn hình chính
        </Button>
      </MessageScreen>
    );
  }

  if (view === "ended") {
    return (
      <MessageScreen title="Cuộc họp đã kết thúc">
        <Button type="primary" size="large" onClick={goHome}>
          Quay lại màn hình chính
        </Button>
      </MessageScreen>
    );
  }

  if (view === "askDenied") {
    return (
      <MessageScreen title="Ai đó trong cuộc gọi đã từ chối yêu cầu của bạn">
        <Button size="large" onClick={handleAsk}>
          Yêu cầu lại
        </Button>
        <Button type="primary" size="large" onClick={goHome}>
          Quay lại màn hình chính
        </Button>
      </MessageScreen>
    );
  }

  if (view === "left") {
    return (
      <PostCallScreen
        reason={leftReason}
        onRejoin={handleJoin}
        onAsk={handleAsk}
      />
    );
  }

  if (view === "inCall" && meeting && join) {
    return (
      <MeetingRoom
        // Every room starts from scratch
        key={join.roomName}
        meeting={meeting}
        join={join}
        breakout={breakout}
        media={media}
        choices={choices}
        effectProcessor={effectProcessor}
        isInstant={isInstant}
        callees={callees}
        onSwitch={handleSwitch}
        onLeft={handleLeft}
      />
    );
  }

  if (!meeting || skipLobby) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <LobbyLayout user={currentUser} choices={choices}>
      {view === "asking" ? (
        <AskingScreen onCancel={handleCancelAsk} />
      ) : (
        <PreJoinScreen
          meeting={meeting}
          joining={view === "joining"}
          onJoin={handleJoin}
          onAsk={handleAsk}
        />
      )}
    </LobbyLayout>
  );
}

export default MeetingPage;
