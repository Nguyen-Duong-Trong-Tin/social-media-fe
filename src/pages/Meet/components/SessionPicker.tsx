import { Result, Select, Spin } from "antd";
import dayjs from "dayjs";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import type { IMeetingSession } from "@/interfaces/meeting.interface";
import { getMeetingSessions } from "@/services/meetingApi";

import { getMeetingErrorMessage } from "../utils/meetingError";

interface SessionPickerProps {
  code: string;
  canPick: (session: IMeetingSession) => boolean;
  /** Shown when there is nothing to pick. */
  empty: ReactNode;
  /** Shows the picked session. */
  children: (session: IMeetingSession) => ReactNode;
}

/** Lets a host choose one of the sessions of a meeting, the latest one first. */
function SessionPicker({ code, canPick, empty, children }: SessionPickerProps) {
  const [sessions, setSessions] = useState<IMeetingSession[] | null>(null);
  const [pickedId, setPickedId] = useState<number>();
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    getMeetingSessions(code)
      .then((loaded) => {
        if (!ignore) setSessions(loaded);
      })
      .catch((reason: unknown) => {
        if (!ignore) {
          setError(
            getMeetingErrorMessage(reason, "Không tải được các buổi họp"),
          );
        }
      });
    return () => {
      ignore = true;
    };
  }, [code]);

  if (error) return <Result status="info" title={error} />;
  if (!sessions) return <Spin className="my-10 w-full" />;

  const choices = sessions.filter(canPick);
  const picked = choices.find(({ id }) => id === pickedId) ?? choices[0];
  if (!picked) return empty;
  return (
    <>
      <Select
        aria-label="Buổi họp"
        className="mb-3 w-full max-w-72"
        value={picked.id}
        onChange={setPickedId}
        options={choices.map(({ id, startedAt }) => ({
          value: id,
          label: `Buổi họp ${dayjs(startedAt).format("HH:mm DD/MM/YYYY")}`,
        }))}
      />
      {children(picked)}
    </>
  );
}

export default SessionPicker;
