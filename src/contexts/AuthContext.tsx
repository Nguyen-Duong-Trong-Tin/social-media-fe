import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";

import { getCookie } from "@/helpers/cookies";
import { clearSession } from "@/helpers/session";
import type { IAuthUser } from "@/interfaces/authUser.interface";
import { getMe, logout as requestLogout } from "@/services/authApi";

type AuthContextValue = {
  currentUser: IAuthUser | null;
  /** True only while the user is loaded for the first time. */
  loading: boolean;
  refreshMe: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<IAuthUser | null>(null);
  const [loading, setLoading] = useState(() =>
    Boolean(getCookie("accessToken")),
  );

  const refreshMe = useCallback(async () => {
    try {
      setCurrentUser(getCookie("accessToken") ? await getMe() : null);
    } catch {
      // Keep the user on a temporary failure, drop it when the session is over
      if (!getCookie("accessToken")) {
        setCurrentUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await requestLogout();
    } catch {
      // Logging out on this device must work even when the backend fails
    }
    clearSession();
    setCurrentUser(null);
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const value = useMemo(
    () => ({ currentUser, loading, refreshMe, logout }),
    [currentUser, loading, refreshMe, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
