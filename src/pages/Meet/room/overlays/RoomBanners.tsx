import { StartAudio, useConnectionState } from "@livekit/components-react";
import { Button } from "antd";
import { ConnectionState } from "livekit-client";

import type { MediaControls } from "../hooks/useMediaControls";
import BreakoutBanner from "./BreakoutBanner";

const CONNECTION_MESSAGES: Partial<Record<ConnectionState, string>> = {
  [ConnectionState.Connecting]: "Đang tham gia…",
  [ConnectionState.Reconnecting]: "Đang kết nối lại…",
  [ConnectionState.SignalReconnecting]: "Đang kết nối lại…",
};

/** Messages at the top of the room. */
function RoomBanners({ controls }: { controls: MediaControls }) {
  const message = CONNECTION_MESSAGES[useConnectionState()];

  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex flex-col items-center gap-2 *:pointer-events-auto">
      {message && (
        <div
          role="status"
          className="rounded-full bg-[#fdd663] px-4 py-2 text-sm font-medium text-[#202124]"
        >
          {message}
        </div>
      )}
      <BreakoutBanner />
      {controls.presenting && (
        <div className="flex items-center gap-3 rounded-full bg-[#2d2e30] py-1.5 pr-1.5 pl-4 text-sm shadow-lg">
          Bạn đang trình bày
          <Button
            type="primary"
            shape="round"
            onClick={controls.togglePresenting}
          >
            Dừng trình bày
          </Button>
        </div>
      )}
      {/* Hides itself once the browser lets the page play sound */}
      <StartAudio
        label="Nhấn để bật âm thanh"
        className="cursor-pointer rounded-full bg-[#8ab4f8] px-4 py-2 text-sm font-medium text-[#202124]"
      />
    </div>
  );
}

export default RoomBanners;
