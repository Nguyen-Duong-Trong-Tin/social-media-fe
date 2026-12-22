import type { Participant } from "livekit-client";
import { useMemo } from "react";

import { parseParticipantMeta } from "../../utils/roomMetadata";
import { useMetadataText } from "./useParticipantState";

/** Name, avatar, role and raised hand of a participant. */
export function useParticipantMeta(participant: Participant) {
  const metadata = useMetadataText(participant);
  const { name } = participant;

  return useMemo(() => parseParticipantMeta(metadata, name), [metadata, name]);
}
