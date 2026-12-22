import type { IAuthUser } from "@/interfaces/authUser.interface";

import { deleteCookie, setCookie } from "./cookies";

const ACCESS_TOKEN_DAYS = 3;
// Same lifetime as the refresh token issued by the backend
const SESSION_DAYS = 7;

const LOGIN_PATH = "/login";
const PUBLIC_PATHS = [
  LOGIN_PATH,
  "/register",
  "/forgot-password",
  "/reset-password",
];

export const saveAccessToken = (accessToken: string) => {
  setCookie("accessToken", accessToken, ACCESS_TOKEN_DAYS);
};

export const saveSession = ({
  accessToken,
  refreshToken,
  user,
}: {
  accessToken: string;
  refreshToken: string;
  user: IAuthUser;
}) => {
  saveAccessToken(accessToken);
  setCookie("refreshToken", refreshToken, SESSION_DAYS);
  setCookie("userId", String(user.id), SESSION_DAYS);
  setCookie("userSlug", user.slug, SESSION_DAYS);
};

export const clearSession = () => {
  deleteCookie("accessToken");
  deleteCookie("refreshToken");
  deleteCookie("userId");
  deleteCookie("userSlug");
};

export const isPublicPath = (pathname: string) =>
  PUBLIC_PATHS.includes(pathname);

/** Pages that people without an account may be on, with requests failing that need one. */
export const isGuestPath = (pathname: string) => pathname.startsWith("/meet/");

/** Login URL that brings the user back to the page they are on now. */
export const getLoginUrl = () => {
  const { pathname, search, hash } = window.location;
  return `${LOGIN_PATH}?redirect=${encodeURIComponent(pathname + search + hash)}`;
};

/**
 * Only paths inside this app are accepted, anything else falls back to "/".
 * The path is normalized by URL first because browsers read "/\evil.com" and
 * "/<tab>/evil.com" as "//evil.com".
 */
export const getSafeRedirect = (redirect: string | null) => {
  if (!redirect?.startsWith("/")) return "/";

  try {
    const url = new URL(redirect, window.location.origin);
    const path = url.pathname + url.search + url.hash;

    if (
      url.origin !== window.location.origin ||
      path.startsWith("//") ||
      url.pathname === LOGIN_PATH
    ) {
      return "/";
    }
    return path;
  } catch {
    return "/";
  }
};
