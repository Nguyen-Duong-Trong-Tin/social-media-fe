import type { IReportCreate } from "@/interfaces/report.interface";

import { http, unwrap } from "./http";

/** Fails with ALREADY_REPORTED while an earlier report of the same thing is open. */
export const createReport = (dto: IReportCreate) =>
  unwrap<null>(http.post("/v1/reports", dto));
