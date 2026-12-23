import { Client } from "@stomp/stompjs";

import { getCookie } from "@/helpers/cookies";
import type { MeetingEvent, SocialEvent } from "@/interfaces/realtime.interface";

import { verifyToken } from "./authApi";

type EventHandler<T> = (event: T) => void;
type ConnectionHandler = (connected: boolean) => void;

/** Every handler of a queue shares one subscription. */
const createQueue = <T>(destination: string) => {
  const handlers = new Set<EventHandler<T>>();

  return {
    subscribe: () => {
      client.subscribe(destination, ({ body }) => {
        const event = JSON.parse(body) as T;
        handlers.forEach((handler) => {
          try {
            handler(event);
          } catch (error) {
            console.error(error);
          }
        });
      });
    },
    listen: (handler: EventHandler<T>) => {
      handlers.add(handler);
      return () => {
        handlers.delete(handler);
      };
    },
  };
};

const meetingQueue = createQueue<MeetingEvent>("/user/queue/meetings");
const socialQueue = createQueue<SocialEvent>("/user/queue/social");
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
    meetingQueue.subscribe();
    socialQueue.subscribe();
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

/** Returns the function that stops listening, also below. */
export const onMeetingEvent = meetingQueue.listen;

export const onSocialEvent = socialQueue.listen;

export const onRealtimeConnection = (handler: ConnectionHandler) => {
  connectionHandlers.add(handler);
  return () => {
    connectionHandlers.delete(handler);
  };
};
