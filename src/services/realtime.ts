import { Client } from "@stomp/stompjs";

import { getCookie } from "@/helpers/cookies";
import type { MeetingEvent } from "@/interfaces/realtime.interface";

import { verifyToken } from "./authApi";

const MEETING_QUEUE = "/user/queue/meetings";

type MeetingEventHandler = (event: MeetingEvent) => void;
type ConnectionHandler = (connected: boolean) => void;

const meetingEventHandlers = new Set<MeetingEventHandler>();
const connectionHandlers = new Set<ConnectionHandler>();

let isRefused = false;

const emitConnection = (connected: boolean) =>
  connectionHandlers.forEach((handler) => handler(connected));

const client = new Client({
  brokerURL: import.meta.env.VITE_WS_URL,
  reconnectDelay: 5000,
  heartbeatIncoming: 10000,
  heartbeatOutgoing: 10000,

  beforeConnect: async () => {
    if (isRefused) {
      // http.ts renews an expired token, or ends the session when it cannot
      isRefused = false;
      await verifyToken().catch(() => undefined);
    }
    client.connectHeaders = {
      Authorization: `Bearer ${getCookie("accessToken")}`,
    };
  },

  // Runs after every reconnect too, and the subscriptions of the old connection are gone
  onConnect: () => {
    client.subscribe(MEETING_QUEUE, ({ body }) => {
      const event = JSON.parse(body) as MeetingEvent;
      meetingEventHandlers.forEach((handler) => {
        try {
          handler(event);
        } catch (error) {
          console.error(error);
        }
      });
    });
    emitConnection(true);
  },

  onStompError: () => {
    isRefused = true;
  },

  onWebSocketClose: () => emitConnection(false),
});

export const connectRealtime = () => client.activate();

export const disconnectRealtime = () => {
  client.deactivate().catch(() => undefined);
  emitConnection(false);
};

/** Every handler shares one subscription. Returns the function that stops listening. */
export const onMeetingEvent = (handler: MeetingEventHandler) => {
  meetingEventHandlers.add(handler);
  return () => {
    meetingEventHandlers.delete(handler);
  };
};

export const onRealtimeConnection = (handler: ConnectionHandler) => {
  connectionHandlers.add(handler);
  return () => {
    connectionHandlers.delete(handler);
  };
};
