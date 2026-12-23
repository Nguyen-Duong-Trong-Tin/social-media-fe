import {
  HomeOutlined,
  SendOutlined,
  StopOutlined,
  TeamOutlined,
  UserAddOutlined,
  UsergroupAddOutlined,
} from "@ant-design/icons";
import { lazy, Suspense } from "react";
import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";

import AllFriends from "./tabs/AllFriends";
import BlockedUsers from "./tabs/BlockedUsers";
import ReceivedRequests from "./tabs/ReceivedRequests";
import SentRequests from "./tabs/SentRequests";
import Suggestions from "./tabs/Suggestions";

// Needs the locations kept by the old backend
const FriendAround = lazy(() => import("./FriendAround"));
const HAS_LEGACY_BACKEND = import.meta.env.VITE_LEGACY_SOCKET === "true";

const HOME_REQUESTS = 8;
const HOME_SUGGESTIONS = 12;
const ALL_SUGGESTIONS = 50;

interface FriendsTab {
  key: string;
  label: string;
  icon: ReactNode;
}

const TABS: FriendsTab[] = [
  { key: "home", label: "Trang chủ", icon: <HomeOutlined /> },
  { key: "requests", label: "Lời mời kết bạn", icon: <UserAddOutlined /> },
  { key: "suggestions", label: "Gợi ý", icon: <UsergroupAddOutlined /> },
  { key: "all", label: "Tất cả bạn bè", icon: <TeamOutlined /> },
  { key: "sent", label: "Lời mời đã gửi", icon: <SendOutlined /> },
  { key: "blocked", label: "Đã chặn", icon: <StopOutlined /> },
];

const pathOf = (tab: string) =>
  tab === "home" ? "/friends" : `/friends?tab=${tab}`;

// The styles of antd for links win over Tailwind without "!"
const SeeAll = ({ tab }: { tab: string }) => (
  <Link to={pathOf(tab)} className="text-blue-600! hover:underline!">
    Xem tất cả
  </Link>
);

function FriendsPage() {
  const [searchParams] = useSearchParams();
  const requested = searchParams.get("tab");
  const activeTab = TABS.some(({ key }) => key === requested)
    ? requested
    : "home";

  return (
    <div className="flex flex-col gap-4 md:flex-row md:gap-8">
      <nav
        aria-label="Bạn bè"
        className="flex shrink-0 gap-1 overflow-x-auto md:w-56 md:flex-col md:overflow-visible"
      >
        <h1 className="m-0 hidden px-3 pb-3 text-2xl font-bold md:block">
          Bạn bè
        </h1>
        {TABS.map(({ key, label, icon }) => (
          <Link
            key={key}
            to={pathOf(key)}
            aria-current={key === activeTab ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 whitespace-nowrap ${
              key === activeTab
                ? "bg-blue-50! font-semibold text-blue-700!"
                : "text-gray-700 hover:bg-gray-100!"
            }`}
          >
            {icon}
            {label}
          </Link>
        ))}
      </nav>

      <div className="min-w-0 flex-1">
        {activeTab === "home" && (
          <>
            <ReceivedRequests
              limit={HOME_REQUESTS}
              extra={<SeeAll tab="requests" />}
            />
            <Suggestions
              limit={HOME_SUGGESTIONS}
              extra={<SeeAll tab="suggestions" />}
            />
            {HAS_LEGACY_BACKEND && (
              <Suspense>
                <FriendAround />
              </Suspense>
            )}
          </>
        )}
        {activeTab === "requests" && <ReceivedRequests />}
        {activeTab === "suggestions" && <Suggestions limit={ALL_SUGGESTIONS} />}
        {activeTab === "all" && <AllFriends />}
        {activeTab === "sent" && <SentRequests />}
        {activeTab === "blocked" && <BlockedUsers />}
      </div>
    </div>
  );
}

export default FriendsPage;
