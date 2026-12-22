import { VideoCameraFilled } from "@ant-design/icons";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import type { IAuthUser } from "@/interfaces/authUser.interface";

import UserAvatar from "../components/UserAvatar";
import type { DeviceChoices } from "../hooks/useDeviceChoices";
import PreviewPanel from "./PreviewPanel";

interface LobbyLayoutProps {
  user: IAuthUser | null;
  choices: DeviceChoices;
  children: ReactNode;
}

/** The camera preview stays open on the left while the right side changes. */
function LobbyLayout({ user, choices, children }: LobbyLayoutProps) {
  const userName = user?.fullName ?? "Bạn";

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#202124]">
      <header className="flex items-center justify-between gap-4 px-5 py-4">
        <Link
          to="/meet"
          className="flex items-center gap-2 text-xl text-[#5f6368]!"
        >
          <VideoCameraFilled className="text-2xl text-[#1a73e8]!" />
          EduMeet
        </Link>
        {user && (
          <div className="flex min-w-0 items-center gap-3 text-sm">
            <span className="hidden truncate sm:block">{user.email}</span>
            <UserAvatar
              userId={user.id}
              name={user.fullName}
              avatar={user.avatar}
              size={36}
            />
          </div>
        )}
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 content-start items-center gap-10 px-5 pb-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:content-center lg:gap-14">
        <PreviewPanel userName={userName} choices={choices} />
        <div className="flex flex-col items-center gap-4 text-center">
          {children}
        </div>
      </main>
    </div>
  );
}

export default LobbyLayout;
