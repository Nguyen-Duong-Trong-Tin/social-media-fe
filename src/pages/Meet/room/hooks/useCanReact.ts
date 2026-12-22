import { useMeetingRoomState } from "./useMeetingRoomState";
import { useMyMeetingRole } from "./useMyMeetingRole";

export function useCanReact() {
  const { settings } = useMeetingRoomState();
  const { isOrganizer } = useMyMeetingRole();
  return settings.allowReactions || isOrganizer;
}
