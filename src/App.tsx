import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import { ToastContainer } from "react-toastify";

import { socket } from "./services/socket";
import { AuthProvider } from "./contexts/AuthContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import { RealtimeProvider } from "./contexts/RealtimeContext";
import { MeetingEventsProvider } from "./contexts/MeetingEventsProvider";
import { SocialEventsProvider } from "./contexts/SocialEventsProvider";

import "./App.css";

function App() {
  useEffect(() => {
    if (import.meta.env.VITE_LEGACY_SOCKET !== "true") return;

    socket.connect();
    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <>
      <ToastContainer />

      <AuthProvider>
        <RealtimeProvider>
          <NotificationProvider>
            <MeetingEventsProvider>
              <SocialEventsProvider>
                <Outlet />
              </SocialEventsProvider>
            </MeetingEventsProvider>
          </NotificationProvider>
        </RealtimeProvider>
      </AuthProvider>
    </>
  );
}

export default App;

