import { useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { Badge } from "antd";
import { MessageOutlined } from "@ant-design/icons";

import AnnouncementBar from "@/partials/AnnouncementBar";
import Footer from "@/partials/Footer";

import Header from "../partials/Header";
import { getCookie } from "../helpers/cookies";
import { getLoginUrl } from "../helpers/session";
import { verifyToken } from "../services/authApi";
import { useNotifications } from "@/contexts/NotificationContext";

import "./layoutDefault.css";

function LayoutDefault() {
  const navigate = useNavigate();
  const { counts } = useNotifications();

  useEffect(() => {
    if (!getCookie("accessToken")) {
      navigate(getLoginUrl(), { replace: true });
      return;
    }

    // http.ts refreshes an expired token and goes to the login page when the session is over
    verifyToken().catch(() => undefined);
  }, [navigate]);

  return (
    <>
      <div className="layout-wrapper">
        <Header />
        <AnnouncementBar />

        <main className="layout-content">
          <div className="container">
            <Outlet />
          </div>
        </main>

        <footer className="layout-footer">
          <Footer />
        </footer>
      </div>

      <button
        type="button"
        className="floating-message-button"
        onClick={() => navigate("/messages")}
        aria-label="Open messages"
      >
        <Badge count={counts.messages} size="small" offset={[6, -4]}>
          <MessageOutlined />
        </Badge>
      </button>
    </>
  );
}

export default LayoutDefault;

