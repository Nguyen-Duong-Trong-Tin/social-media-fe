import type { IUserProfile } from "@/interfaces/friend.interface";
import type { IUserBrief } from "@/interfaces/meeting.interface";

import { http, unwrap } from "./http";

/** The backend needs at least 2 characters: part of a name, or a whole email. */
export const searchUsers = (q: string, limit = 10) =>
  unwrap<IUserBrief[]>(http.get("/v1/users/search", { params: { q, limit } }));

/** Fails with 404 when the user does not exist, or blocked the current user. */
export const getUserProfile = (slug: string) =>
  unwrap<IUserProfile>(
    http.get(`/v1/users/profile/${encodeURIComponent(slug)}`),
  );

/** Logs the current user out everywhere, on this device too. */
export const changePassword = (dto: {
  currentPassword: string;
  newPassword: string;
}) => unwrap<null>(http.post("/v1/users/me/change-password", dto));
