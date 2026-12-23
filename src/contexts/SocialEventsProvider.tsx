import { Button } from "antd";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import { getFriendErrorMessage } from "@/helpers/friendError";
import { useReconnect } from "@/hooks/useReconnect";
import {
  notifyRelationshipChange,
  useRelationshipChange,
} from "@/hooks/useRelationshipChange";
import { useSocialEvent } from "@/hooks/useSocialEvent";
import type { IFriendRequest } from "@/interfaces/friend.interface";
import UserAvatar from "@/pages/Meet/components/UserAvatar";
import {
  acceptFriendRequest,
  declineFriendRequest,
  getRelationship,
  getRequestCount,
} from "@/services/friendApi";

import { useAuth } from "./AuthContext";

const TOAST_MS = 10000;
const ANSWERED_TOAST_MS = 3000;

type SocialEventsContextValue = {
  /** Friend requests waiting for an answer. */
  friendRequestCount: number;
  refreshFriendRequestCount: () => Promise<void>;
  adjustFriendRequestCount: (delta: number) => void;
};

const SocialEventsContext = createContext<SocialEventsContextValue | undefined>(
  undefined,
);

const requestToastId = (requestId: number) => `FRIEND_REQUEST-${requestId}`;

/** These tabs show new requests by themselves. */
const isShowingRequests = () => {
  const { pathname, search } = window.location;
  const tab = new URLSearchParams(search).get("tab") ?? "home";
  return pathname === "/friends" && ["home", "requests"].includes(tab);
};

/** Counts friend requests, and announces them on every page. */
export function SocialEventsProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const userId = currentUser?.id;
  const [friendRequestCount, setFriendRequestCount] = useState(0);

  const refreshFriendRequestCount = useCallback(async () => {
    if (!userId) {
      setFriendRequestCount(0);
      return;
    }
    try {
      setFriendRequestCount((await getRequestCount()).received);
    } catch {
      // The old number is better than none
    }
  }, [userId]);

  const adjustFriendRequestCount = useCallback(
    (delta: number) =>
      setFriendRequestCount((current) => Math.max(0, current + delta)),
    [],
  );

  useEffect(() => {
    refreshFriendRequestCount();
    window.addEventListener("focus", refreshFriendRequestCount);
    return () => {
      window.removeEventListener("focus", refreshFriendRequestCount);
    };
  }, [refreshFriendRequestCount]);

  useReconnect(refreshFriendRequestCount);

  // Answering or blocking may have closed a request
  useRelationshipChange(refreshFriendRequestCount);

  useSocialEvent(
    [
      "FRIEND_REQUEST_RECEIVED",
      "FRIEND_REQUEST_CANCELED",
      "FRIEND_REQUEST_ACCEPTED",
    ],
    (event) => {
      switch (event.type) {
        case "FRIEND_REQUEST_RECEIVED": {
          adjustFriendRequestCount(1);
          if (isShowingRequests()) break;
          const { request } = event.data;
          toast(<FriendRequestToast request={request} />, {
            toastId: requestToastId(request.id),
            autoClose: TOAST_MS,
            closeOnClick: false,
          });
          break;
        }
        case "FRIEND_REQUEST_CANCELED":
          adjustFriendRequestCount(-1);
          toast.dismiss(requestToastId(event.data.requestId));
          break;
        case "FRIEND_REQUEST_ACCEPTED": {
          const { user } = event.data;
          const toastId = `FRIEND_REQUEST_ACCEPTED-${user.id}`;
          toast(
            <div className="flex items-center gap-3">
              <UserAvatar
                userId={user.id}
                name={user.fullName}
                avatar={user.avatar}
                size={40}
              />
              <span className="min-w-0 flex-1 break-words">
                <b>{user.fullName}</b> đã chấp nhận lời mời kết bạn của bạn
              </span>
              <Button
                type="link"
                size="small"
                onClick={() => {
                  toast.dismiss(toastId);
                  navigate(`/profile/${user.slug}`);
                }}
              >
                Xem
              </Button>
            </div>,
            { toastId, autoClose: TOAST_MS, closeOnClick: false },
          );
          break;
        }
      }
    },
  );

  const value = useMemo(
    () => ({
      friendRequestCount,
      refreshFriendRequestCount,
      adjustFriendRequestCount,
    }),
    [friendRequestCount, refreshFriendRequestCount, adjustFriendRequestCount],
  );

  return (
    <SocialEventsContext.Provider value={value}>
      {children}
    </SocialEventsContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useSocialEvents = () => {
  const context = useContext(SocialEventsContext);
  if (!context) {
    throw new Error("useSocialEvents must be used within SocialEventsProvider");
  }
  return context;
};

/** Toasts are drawn outside the providers, so nothing here may use their contexts. */
function FriendRequestToast({ request }: { request: IFriendRequest }) {
  const { id, user, mutualFriendCount } = request;
  const [isBusy, setIsBusy] = useState(false);
  const [result, setResult] = useState("");

  // Also when it was answered elsewhere on the page
  useRelationshipChange(({ userId, status }) => {
    if (userId !== user.id || status === "REQUEST_RECEIVED") return;
    setResult(status === "FRIENDS" ? "Đã là bạn bè" : "Đã xoá lời mời");
    toast.update(requestToastId(id), { autoClose: ANSWERED_TOAST_MS });
  });

  const answer = async (accept: boolean) => {
    setIsBusy(true);
    try {
      const relationship = accept
        ? await acceptFriendRequest(id)
        : await declineFriendRequest(id).then(() => getRelationship(user.id));
      notifyRelationshipChange(relationship);
    } catch (error) {
      toast.dismiss(requestToastId(id));
      toast.error(getFriendErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="flex w-full items-start gap-3">
      <UserAvatar
        userId={user.id}
        name={user.fullName}
        avatar={user.avatar}
        size={44}
      />
      <div className="min-w-0 flex-1">
        <div className="break-words">
          <b>{user.fullName}</b> đã gửi cho bạn lời mời kết bạn
        </div>
        {mutualFriendCount > 0 && (
          <div className="text-sm text-gray-500">
            {mutualFriendCount} bạn chung
          </div>
        )}
        {result ? (
          <div className="mt-1 font-medium text-green-700">{result}</div>
        ) : (
          <div className="mt-2 flex gap-2">
            <Button
              type="primary"
              size="small"
              disabled={isBusy}
              onClick={() => answer(true)}
            >
              Xác nhận
            </Button>
            <Button
              size="small"
              disabled={isBusy}
              onClick={() => answer(false)}
            >
              Xoá
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
