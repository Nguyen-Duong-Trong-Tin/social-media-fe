import type { IAnnouncement } from "@/interfaces/announcement.interface";

import { http, unwrap } from "./http";

/** At most 3, warnings first. */
export const getActiveAnnouncements = () =>
  unwrap<IAnnouncement[]>(http.get("/v1/announcements/active"));
