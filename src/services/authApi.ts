import type { IAuthUser } from "@/interfaces/authUser.interface";

import { http, LOGIN_API, LOGOUT_API, unwrap } from "./http";

export const loginUser = (email: string, password: string) =>
  unwrap<{ accessToken: string; refreshToken: string; user: IAuthUser }>(
    http.post(LOGIN_API, { email, password }),
  );

export const registerUser = (dto: {
  fullName: string;
  email: string;
  password: string;
  bio?: string;
}) => unwrap<IAuthUser>(http.post("/v1/auth/register", dto));

export const getMe = () => unwrap<IAuthUser>(http.post("/v1/auth/user/me"));

export const verifyToken = () =>
  unwrap<boolean>(http.post("/v1/auth/verify-token"));

// The timeout keeps the logout button from hanging on an unreachable backend
export const logout = () =>
  unwrap<null>(http.post(LOGOUT_API, undefined, { timeout: 5000 }));
