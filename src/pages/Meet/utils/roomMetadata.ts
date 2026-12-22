import type {
  MeetingAccessType,
  MeetingRole,
} from "@/interfaces/meeting.interface";

export interface MeetingSettings {
  accessType: MeetingAccessType;
  allowScreenShare: boolean;
  allowChat: boolean;
  allowReactions: boolean;
  allowMicrophone: boolean;
  allowCamera: boolean;
  muteOnEntry: boolean;
}

/** Metadata of the LiveKit room, written by the backend only. */
export interface RoomMetadata {
  meetingId: number;
  code: string;
  sessionId: number;
  title: string;
  settings: MeetingSettings;
  recording: {
    active: boolean;
    recordingId: number | null;
    startedByName: string | null;
  };
  captions: { active: boolean };
  transcript: { active: boolean };
  notes: { active: boolean };
}

/** Metadata of a LiveKit participant, written by the backend only. */
export interface ParticipantMeta {
  userId: number;
  fullName: string;
  avatar: string | null;
  role: MeetingRole;
  /** Epoch milliseconds. */
  handRaisedAt: number | null;
  guest: boolean;
}

const parseJson = <T>(text: string | undefined): Partial<T> => {
  if (!text) return {};
  try {
    return (JSON.parse(text) as Partial<T> | null) ?? {};
  } catch {
    return {};
  }
};

/** Fields missing from the metadata, e.g. before connecting, come from the fallback. */
export const parseRoomMetadata = (
  text: string | undefined,
  fallback: RoomMetadata,
): RoomMetadata => {
  const parsed = parseJson<RoomMetadata>(text);
  return {
    ...fallback,
    ...parsed,
    settings: { ...fallback.settings, ...parsed.settings },
  };
};

export const parseParticipantMeta = (
  text: string | undefined,
  name = "",
): ParticipantMeta => ({
  userId: 0,
  fullName: name,
  avatar: null,
  role: "PARTICIPANT",
  handRaisedAt: null,
  guest: false,
  ...parseJson<ParticipantMeta>(text),
});

export const hasHostRights = (role: MeetingRole) => role !== "PARTICIPANT";
