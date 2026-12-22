import type {
  IGuestAdmission,
  IMeetingDetail,
  IMeetingJoin,
} from "@/interfaces/meeting.interface";

const NAME_KEY = "edumeet-guest-name";

export const readGuestName = () => localStorage.getItem(NAME_KEY) ?? "";

export const saveGuestName = (name: string) =>
  localStorage.setItem(NAME_KEY, name);

const getStorageKey = (code: string) => `edumeet-guest-${code}`;

/** Lets a guest back in after reloading the page. Gone when the tab is closed. */
export const readGuestKey = (code: string) =>
  sessionStorage.getItem(getStorageKey(code));

export const saveGuestKey = (code: string, guestKey: string | null) => {
  if (guestKey) {
    sessionStorage.setItem(getStorageKey(code), guestKey);
  } else {
    sessionStorage.removeItem(getStorageKey(code));
  }
};

export const toGuestJoin = (
  admission: Required<IGuestAdmission>,
): IMeetingJoin => ({
  serverUrl: admission.serverUrl,
  token: admission.token,
  identity: admission.identity,
  roomName: admission.roomName,
  sessionId: admission.sessionId,
  role: "PARTICIPANT",
});

/**
 * Guests may not read the meeting itself. The metadata of the room replaces most of this once they are connected.
 */
export const toGuestMeeting = (
  code: string,
  title: string,
  admission: IGuestAdmission,
): IMeetingDetail => ({
  id: 0,
  code,
  joinUrl: window.location.href,
  title,
  description: null,
  groupId: null,
  groupName: null,
  groupSlug: null,
  hostId: 0,
  hostName: "",
  hostAvatar: null,
  scheduledStartAt: null,
  scheduledEndAt: null,
  accessType: "TRUSTED",
  hostMustJoinFirst: false,
  muteOnEntry: admission.muteOnEntry ?? false,
  allowScreenShare: true,
  allowChat: false,
  allowReactions: true,
  allowMicrophone: admission.allowMicrophone ?? true,
  allowCamera: admission.allowCamera ?? true,
  allowGuests: true,
  live: true,
  activeSessionId: admission.sessionId ?? null,
  liveStartedAt: null,
  createdAt: "",
  updatedAt: "",
  myRole: "PARTICIPANT",
  joinMode: "DIRECT",
  liveParticipants: [],
  liveParticipantCount: 0,
  alreadyInCall: false,
  recordingActive: false,
  myAdmissionStatus: "ADMITTED",
});
