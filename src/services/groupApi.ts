import type { IMyGroup } from "@/interfaces/meeting.interface";

import { http, unwrap } from "./http";

/** Groups the current user is an approved member of. */
export const getMyGroups = () => unwrap<IMyGroup[]>(http.get("/v1/groups/my"));

export const getGroupBySlug = (slug: string) =>
  unwrap<IMyGroup>(http.get(`/v1/groups/slug/${encodeURIComponent(slug)}`));
