import dayjs from "dayjs";

import type { IBreakoutTarget } from "@/interfaces/meeting.interface";

export const getEndTime = ({ endsAt }: Pick<IBreakoutTarget, "endsAt">) =>
  endsAt ? dayjs(endsAt).valueOf() : null;

/** 65 → "01:05" */
export const formatSeconds = (seconds: number) =>
  [Math.floor(seconds / 60), seconds % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
