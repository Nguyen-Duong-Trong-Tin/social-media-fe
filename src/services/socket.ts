import { io } from "socket.io-client";

const backendDomain = import.meta.env.VITE_BACKEND_DOMAIN;

export const socket = io(backendDomain, {
  // App connects it, only when VITE_LEGACY_SOCKET is "true"
  autoConnect: false,
  transports: ["websocket"],
  reconnectionDelayMax: 10000,
});

