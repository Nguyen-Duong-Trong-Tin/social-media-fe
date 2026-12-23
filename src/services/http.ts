import axios from "axios";
import type { AxiosResponse, InternalAxiosRequestConfig } from "axios";

import { getCookie } from "@/helpers/cookies";
import {
  clearSession,
  getLoginUrl,
  isGuestPath,
  isPublicPath,
  saveAccessToken,
} from "@/helpers/session";

/** Every response of the Java backend has this shape. */
export interface IApiResponse<T> {
  status: number;
  message: string;
  errors: string[] | null;
  data: T;
}

type RequestConfig = InternalAxiosRequestConfig & { isRetry?: boolean };

export const LOGIN_API = "/v1/auth/user/login";
export const LOGOUT_API = "/v1/auth/logout";
const REFRESH_TOKEN_API = "/v1/auth/refresh-token";

const baseURL = import.meta.env.VITE_API_BASE_URL;

export const http = axios.create({ baseURL });

const getBearer = () => {
  const accessToken = getCookie("accessToken");
  return accessToken ? `Bearer ${accessToken}` : undefined;
};

const requestNewAccessToken = async () => {
  const accessToken = getCookie("accessToken");
  const refreshToken = getCookie("refreshToken");
  if (!accessToken || !refreshToken) {
    throw new Error("No session to refresh");
  }

  // Plain axios: a 401 here must not go through the interceptors below
  const response = await axios.post<IApiResponse<{ accessToken: string }>>(
    baseURL + REFRESH_TOKEN_API,
    { accessToken, refreshToken },
  );
  saveAccessToken(response.data.data.accessToken);
};

let refreshing: Promise<void> | null = null;

// Requests failing with 401 at the same time share one refresh call
const refreshAccessToken = () => {
  refreshing ??= requestNewAccessToken().finally(() => {
    refreshing = null;
  });
  return refreshing;
};

// A network error or a 5xx says nothing about the session, so the user stays logged in
const isSessionOver = (refreshError: unknown) => {
  if (!axios.isAxiosError(refreshError)) return true;
  const status = refreshError.response?.status;
  return status !== undefined && status < 500;
};

http.interceptors.request.use((config) => {
  const bearer = getBearer();
  if (bearer) {
    config.headers.Authorization = bearer;
  }
  return config;
});

http.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error) || error.response?.status !== 401) {
    throw error;
  }

  const config = error.config as RequestConfig | undefined;
  if (!config || config.isRetry || config.url === LOGIN_API) {
    throw error;
  }

  // Never logged in, so there is no session to renew or to lose
  if (
    !config.headers.Authorization &&
    !getBearer() &&
    isGuestPath(window.location.pathname)
  ) {
    throw error;
  }

  // The token may have been renewed while this request was on its way
  const bearer = getBearer();
  const isRenewed = bearer && bearer !== config.headers.Authorization;

  if (!isRenewed) {
    try {
      await refreshAccessToken();
    } catch (refreshError) {
      if (isSessionOver(refreshError)) {
        clearSession();
        // Logging out goes to the login page by itself
        if (
          config.url !== LOGOUT_API &&
          !isPublicPath(window.location.pathname)
        ) {
          window.location.href = getLoginUrl();
        }
      }
      throw error;
    }
  }

  config.isRetry = true;
  return http(config);
});

export const unwrap = async <T>(
  request: Promise<AxiosResponse<IApiResponse<T>>>,
) => {
  const response = await request;
  return response.data.data;
};

/** A code comes first, and may be followed by its details. */
export const getErrors = (error: unknown) =>
  axios.isAxiosError<IApiResponse<unknown>>(error)
    ? (error.response?.data?.errors ?? [])
    : [];

/** First error sent by the backend, or the fallback when there is none. */
export const getErrorMessage = (error: unknown, fallback: string) =>
  getErrors(error)[0] ?? fallback;
