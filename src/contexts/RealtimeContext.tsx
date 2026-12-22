import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import {
  connectRealtime,
  disconnectRealtime,
  onRealtimeConnection,
} from "@/services/realtime";

import { useAuth } from "./AuthContext";

type RealtimeContextValue = { connected: boolean };

const RealtimeContext = createContext<RealtimeContextValue | undefined>(
  undefined,
);

/** Keeps the realtime connection open while a user is logged in. */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useAuth();
  const userId = currentUser?.id;
  const [connected, setConnected] = useState(false);

  useEffect(() => onRealtimeConnection(setConnected), []);

  useEffect(() => {
    if (!userId) return;

    connectRealtime();
    return disconnectRealtime;
  }, [userId]);

  const value = useMemo(() => ({ connected }), [connected]);

  return (
    <RealtimeContext.Provider value={value}>
      {children}
    </RealtimeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useRealtime = () => {
  const context = useContext(RealtimeContext);
  if (!context) {
    throw new Error("useRealtime must be used within RealtimeProvider");
  }
  return context;
};
