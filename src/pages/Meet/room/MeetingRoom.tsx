import { LiveKitRoom, RoomAudioRenderer } from "@livekit/components-react";
import { ConfigProvider, theme } from "antd";
import { ConnectionState, MediaDeviceFailure, Room } from "livekit-client";
import type { DisconnectReason, VideoCaptureOptions } from "livekit-client";
import { useState } from "react";
import { toast } from "react-toastify";

import type {
  IBreakoutTarget,
  ICallee,
  IMeetingDetail,
  IMeetingJoin,
} from "@/interfaces/meeting.interface";

import { EFFECT_ERROR } from "../hooks/useCameraEffect";
import type { DeviceChoices } from "../hooks/useDeviceChoices";
import { getAudioCaptureOptions } from "../utils/audioCapture";
import { getDeviceErrorMessage } from "../utils/deviceError";
import { hasHostRights } from "../utils/roomMetadata";
import { ActivitiesProvider } from "./contexts/ActivitiesContext";
import { BreakoutProvider } from "./contexts/BreakoutContext";
import type { MediaState, SwitchRoom } from "./contexts/BreakoutContext";
import { CaptionsProvider } from "./contexts/CaptionsContext";
import { ChatProvider } from "./contexts/ChatContext";
import { EffectsProvider } from "./contexts/EffectsContext";
import { JoinRequestsProvider } from "./contexts/JoinRequestsContext";
import { RaisedHandsProvider } from "./contexts/RaisedHandsContext";
import { ReactionsProvider } from "./contexts/ReactionsContext";
import { RecordingProvider } from "./contexts/RecordingContext";
import { getSendResolution } from "./hooks/useVideoQuality";
import { MeetingUiProvider } from "./MeetingUiContext";
import RoomStage from "./RoomStage";

const ROOM_THEME = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: "#8ab4f8",
    colorLink: "#8ab4f8",
    colorText: "#e8eaed",
    colorBgElevated: "#2d2e30",
    colorBgContainer: "#202124",
  },
  // Dark text on the light blue
  components: {
    Button: { primaryColor: "#202124", solidTextColor: "#202124" },
  },
};

const createRoom = (
  choices: DeviceChoices,
  processor: VideoCaptureOptions["processor"],
) =>
  new Room({
    adaptiveStream: true,
    dynacast: true,
    publishDefaults: { simulcast: true },
    audioCaptureDefaults: {
      deviceId: choices.micId,
      ...getAudioCaptureOptions(choices.audio),
    },
    videoCaptureDefaults: {
      deviceId: choices.cameraId,
      resolution: getSendResolution(),
      processor,
    },
    audioOutput: { deviceId: choices.speakerId },
  });

const ERROR_NAMES: Record<MediaDeviceFailure, string> = {
  [MediaDeviceFailure.PermissionDenied]: "NotAllowedError",
  [MediaDeviceFailure.NotFound]: "NotFoundError",
  [MediaDeviceFailure.DeviceInUse]: "NotReadableError",
  [MediaDeviceFailure.Other]: "",
};

const handleDeviceFailure = (
  failure = MediaDeviceFailure.Other,
  kind?: MediaDeviceKind,
) => {
  const error = new Error();
  error.name = ERROR_NAMES[failure];
  const device = kind === "videoinput" ? "máy ảnh" : "micrô";
  toast.error(getDeviceErrorMessage(error, device), { toastId: kind });
};

export interface MeetingRoomProps {
  meeting: IMeetingDetail;
  join: IMeetingJoin;
  /** The breakout room to be in, or null for the main room. */
  breakout: IBreakoutTarget | null;
  /** Devices that were on in the room before this one. Without it the choices count. */
  media?: MediaState;
  choices: DeviceChoices;
  /** Effect of the camera, ready before it starts so nobody sees it without. */
  effectProcessor: VideoCaptureOptions["processor"];
  /** The user has just created this meeting to start it right away. */
  isInstant: boolean;
  /** People to call as soon as the room opens. */
  callees: ICallee[];
  onSwitch: SwitchRoom;
  onLeft: (reason?: DisconnectReason) => void;
}

function MeetingRoom({
  meeting,
  join,
  breakout,
  media,
  choices,
  effectProcessor,
  isInstant,
  callees,
  onSwitch,
  onLeft,
}: MeetingRoomProps) {
  const [room] = useState(() => createRoom(choices, effectProcessor));
  // The choices change during the call, but only the ones made in the lobby start the devices
  const [initial] = useState(() => {
    const isHost = hasHostRights(join.role);
    return {
      audio:
        (media?.mic ?? choices.micEnabled) &&
        (meeting.allowMicrophone || isHost),
      video:
        (media?.camera ?? choices.cameraEnabled) &&
        (meeting.allowCamera || isHost),
    };
  });

  return (
    <ConfigProvider theme={ROOM_THEME}>
      <LiveKitRoom
        room={room}
        serverUrl={join.serverUrl}
        token={join.token}
        connect
        audio={initial.audio}
        video={initial.video}
        onDisconnected={onLeft}
        onError={() => {
          // Device errors come here too, but they leave the room connected
          if (room.state === ConnectionState.Disconnected) onLeft();
        }}
        onMediaDeviceFailure={(failure, kind) => {
          if (
            kind === "videoinput" &&
            failure === MediaDeviceFailure.Other &&
            choices.effect.options
          ) {
            toast.error(EFFECT_ERROR, { toastId: "camera-effect" });
          } else {
            handleDeviceFailure(failure, kind);
          }
        }}
      >
        <MeetingUiProvider
          meeting={meeting}
          join={join}
          breakout={breakout}
          choices={choices}
        >
          <JoinRequestsProvider>
            <ChatProvider>
              <RaisedHandsProvider>
                <ReactionsProvider>
                  <RecordingProvider>
                    <EffectsProvider>
                      <CaptionsProvider>
                        <ActivitiesProvider>
                          <BreakoutProvider onSwitch={onSwitch}>
                            <RoomStage
                              isInstant={isInstant}
                              callees={callees}
                            />
                          </BreakoutProvider>
                        </ActivitiesProvider>
                      </CaptionsProvider>
                    </EffectsProvider>
                  </RecordingProvider>
                </ReactionsProvider>
              </RaisedHandsProvider>
            </ChatProvider>
          </JoinRequestsProvider>
        </MeetingUiProvider>
        <RoomAudioRenderer />
      </LiveKitRoom>
    </ConfigProvider>
  );
}

export default MeetingRoom;
