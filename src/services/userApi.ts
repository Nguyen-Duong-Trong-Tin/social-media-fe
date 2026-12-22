import type { IUserBrief } from "@/interfaces/meeting.interface";

import { http, unwrap } from "./http";

/** The backend needs at least 2 characters: part of a name, or a whole email. */
export const searchUsers = (q: string, limit = 10) =>
  unwrap<IUserBrief[]>(http.get("/v1/users/search", { params: { q, limit } }));
