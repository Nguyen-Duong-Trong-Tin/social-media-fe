import { useMeetingRoomState } from "./useMeetingRoomState";
import { useMyMeetingRole } from "./useMyMeetingRole";

export function useCanReact() {
  const { settings } = useMeetingRoomState();
  const { canModerate } = useMyMeetingRole();
  return settings.allowReactions || canModerate;
}
