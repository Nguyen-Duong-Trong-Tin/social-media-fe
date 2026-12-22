import { createBrowserRouter } from "react-router-dom";

import App from "../App";
import Home from "../pages/Home";
import Login from "../pages/Login";
import NotFound from "../pages/NotFound";
import Register from "../pages/Register";
import LayoutDefault from "../layouts/default";
import Profile from "../pages/Profile";
import GroupsPage from "@/pages/Groups";
import MyGroupsPage from "@/pages/MyGroups";
import GroupProfilePage from "@/pages/GroupProfile";
import GroupProfileViewInvitation from "@/pages/GroupProfile/GroupProfileViewInvitation";
import GroupProfileTasksScoringDetail from "@/pages/GroupProfile/GroupProfileTasksScoringDetail";
import FriendsPage from "@/pages/Friends";
import SearchPage from "@/pages/Search";
import RoomChat from "@/pages/RoomChat";
import MessagesPage from "@/pages/Messages";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import MeetPage from "@/pages/Meet";

const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        element: <LayoutDefault />,
        children: [
          {
            index: true,
            element: <Home />,
          },
          {
            path: "profile/:slug",
            element: <Profile />,
          },
          {
            path: "groups/:groupTopicSlug",
            element: <GroupsPage />,
          },
          {
            path: "my-groups",
            element: <MyGroupsPage />,
          },
          {
            path: "group-profile/:slug",
            element: <GroupProfilePage />,
          },
          {
            path: "group-profile/view-invitation/:slug",
            element: <GroupProfileViewInvitation />,
          },
          {
            path: "group-profile/scoring/:taskGroupSubmissionSlug",
            element: <GroupProfileTasksScoringDetail />,
          },
          {
            path: "friends",
            element: <FriendsPage />,
          },
          {
            path: "messages",
            element: <MessagesPage />,
          },
          {
            path: "room-chat/:roomChatId",
            element: <RoomChat />,
          },
          {
            path: "search",
            element: <SearchPage />,
          },
          {
            path: "meet",
            element: <MeetPage />,
          },
        ],
      },
      {
        // Full screen, so it is outside LayoutDefault
        path: "meet/:code",
        // Loaded on demand: the video libraries are big and only used here
        lazy: async () => ({
          Component: (await import("@/pages/Meet/MeetingPage")).default,
        }),
        hydrateFallbackElement: <></>,
      },
      {
        path: "login",
        element: <Login />,
      },
      {
        path: "register",
        element: <Register />,
      },
      {
        path: "forgot-password",
        element: <ForgotPassword />,
      },
      {
        path: "reset-password",
        element: <ResetPassword />,
      },
      {
        path: "*",
        element: <NotFound />,
      },
    ],
  },
]);

export default router;
