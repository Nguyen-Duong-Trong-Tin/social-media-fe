export type MeetingAccessType = "OPEN" | "TRUSTED" | "RESTRICTED";
/** Long-term role stored for an invited person. */
export type MeetingParticipantRole = "HOST" | "CO_HOST" | "INVITEE";
/** Effective role of a user in a meeting. */
export type MeetingRole = "HOST" | "CO_HOST" | "PARTICIPANT";
export type MeetingJoinMode = "DIRECT" | "ASK" | "WAIT_FOR_HOST" | "DENIED";
export type MeetingAdmissionStatus =
  "PENDING" | "ADMITTED" | "DENIED" | "REMOVED";
export type MeetingListScope = "ALL" | "UPCOMING" | "LIVE" | "PAST";
export type MeetingTrackSource = "MICROPHONE" | "CAMERA" | "SCREEN_SHARE";
export type MeetingRecordingStatus =
  "STARTING" | "RECORDING" | "READY" | "FAILED";
export type MeetingNotesStatus = "PENDING" | "PROCESSING" | "READY" | "FAILED";

/** Dates are local times without a zone, e.g. "2026-12-20T19:00:00". */
export interface IPage<T> {
  page: number;
  size: number;
  totalPages: number;
  items: T[];
}

export interface IUserBrief {
  id: number;
  fullName: string;
  slug: string;
  avatar: string | null;
}

export interface IMyGroup {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  invitation: string | null;
  avatar: string | null;
  coverPhoto: string | null;
  isActive: boolean;
  groupTopicId: number;
  createdAt: string;
  updatedAt: string;
  /** Null when the caller is not a member. */
  myRole: "OWNER" | "TEACHER" | "MEMBER" | null;
  myStatus: "PENDING" | "APPROVED" | null;
}

export interface IMeeting {
  id: number;
  code: string;
  joinUrl: string;
  title: string;
  description: string | null;
  /** Null for personal meetings. */
  groupId: number | null;
  groupName: string | null;
  groupSlug: string | null;
  hostId: number;
  hostName: string;
  hostAvatar: string | null;
  scheduledStartAt: string | null;
  scheduledEndAt: string | null;
  accessType: MeetingAccessType;
  hostMustJoinFirst: boolean;
  muteOnEntry: boolean;
  allowScreenShare: boolean;
  allowChat: boolean;
  allowReactions: boolean;
  allowMicrophone: boolean;
  allowCamera: boolean;
  /** People without an account may ask to join, unless the access type is RESTRICTED. */
  allowGuests: boolean;
  live: boolean;
  activeSessionId: number | null;
  liveStartedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IMeetingLiveParticipant {
  userId: number;
  fullName: string;
  avatar: string | null;
}

export interface IMeetingDetail extends IMeeting {
  myRole: MeetingRole;
  joinMode: MeetingJoinMode;
  /** At most 6 people, see liveParticipantCount for the total. */
  liveParticipants: IMeetingLiveParticipant[];
  liveParticipantCount: number;
  alreadyInCall: boolean;
  recordingActive: boolean;
  myAdmissionStatus: MeetingAdmissionStatus | null;
}

export interface IMeetingJoin {
  serverUrl: string;
  token: string;
  identity: string;
  roomName: string;
  sessionId: number;
  role: MeetingRole;
}

export interface IMeetingSession {
  id: number;
  meetingId: number;
  meetingCode: string;
  meetingTitle: string;
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number;
  startedById: number | null;
  startedByName: string | null;
  participantCount: number;
  recordingCount: number;
  pollCount: number;
  hasTranscript: boolean;
  /** Also while they are being made, or when that failed. */
  hasNotes: boolean;
}

export interface IMeetingAttendance {
  userId: number;
  fullName: string;
  email: string;
  avatar: string | null;
  firstJoinedAt: string;
  lastLeftAt: string | null;
  totalSeconds: number;
  joinCount: number;
}

export interface IMeetingJoinRequest {
  userId: number;
  fullName: string;
  avatar: string | null;
  status: MeetingAdmissionStatus;
  requestedAt: string;
}

/** Somebody without an account who asks to join, as the hosts see them. */
export interface IGuestRequest {
  id: number;
  displayName: string;
  status: MeetingAdmissionStatus;
  requestedAt: string;
}

/** What a guest is told about their own request. What is optional comes once they are admitted. */
export interface IGuestAdmission {
  /** Secret of the guest. */
  guestKey: string;
  status: MeetingAdmissionStatus;
  serverUrl?: string;
  token?: string;
  identity?: string;
  roomName?: string;
  sessionId?: number;
  allowMicrophone?: boolean;
  allowCamera?: boolean;
  muteOnEntry?: boolean;
}

/** What people without an account may know about a meeting. */
export interface IMeetingPublicInfo {
  /** Null when guests are not allowed. */
  title: string | null;
  allowGuests: boolean;
  live: boolean;
}

export interface IMeetingInvitee {
  userId: number;
  fullName: string;
  avatar: string | null;
  email: string;
  role: MeetingParticipantRole;
}

export interface IMeetingMessage {
  id: number;
  sessionId: number;
  userId: number;
  fullName: string;
  avatar: string | null;
  content: string;
  createdAt: string;
}

export interface IMeetingRecording {
  id: number;
  meetingId: number;
  meetingCode: string;
  meetingTitle: string;
  sessionId: number;
  status: MeetingRecordingStatus;
  startedById: number | null;
  startedByName: string | null;
  startedAt: string | null;
  endedAt: string | null;
  durationSeconds: number | null;
  sizeBytes: number | null;
  hasAudio: boolean;
  createdAt: string;
}

export interface IPlaybackUrl {
  url: string;
  expiresAt: string;
}

export interface ITranscriptSegmentCreate {
  text: string;
  lang: string;
  /** Epoch milliseconds. */
  spokenAt: number;
}

export interface ITranscriptSegment {
  id: number;
  userId: number;
  fullName: string;
  text: string;
  lang: string;
  spokenAt: string;
}

export interface IMeetingNotes {
  status: MeetingNotesStatus;
  source: "TRANSCRIPT" | "AUDIO" | null;
  contentMarkdown: string | null;
  model: string | null;
  /** Why there are none, for the user. */
  error: string | null;
  updatedAt: string;
}

export interface IMeetingCreate {
  title?: string;
  description?: string;
  groupId?: number;
  scheduledStartAt?: string;
  scheduledEndAt?: string;
  accessType?: MeetingAccessType;
  hostMustJoinFirst?: boolean;
  muteOnEntry?: boolean;
  inviteeIds?: number[];
}

/** Missing fields are left unchanged. */
export interface IMeetingUpdate {
  title?: string;
  description?: string;
  scheduledStartAt?: string;
  scheduledEndAt?: string;
  accessType?: MeetingAccessType;
  hostMustJoinFirst?: boolean;
  muteOnEntry?: boolean;
  allowScreenShare?: boolean;
  allowChat?: boolean;
  allowReactions?: boolean;
  allowMicrophone?: boolean;
  allowCamera?: boolean;
  allowGuests?: boolean;
}

export interface IPageParams {
  /** Starts at 0. */
  page?: number;
  size?: number;
}

export interface IMeetingFind extends IPageParams {
  groupId?: number;
  scope?: MeetingListScope;
  keyword?: string;
}

export interface IMeetingPollCreate {
  question: string;
  /** 2 to 10 different ones. */
  options: string[];
  showResults: boolean;
}

export interface IMeetingPoll {
  id: number;
  createdById: number;
  question: string;
  status: "OPEN" | "CLOSED";
  /** When false, only hosts see the results while the poll is open. */
  showResults: boolean;
  /** The count is null while the results are hidden from me. */
  options: { id: number; label: string; count: number | null }[];
  totalVotes: number;
  /** Always null in what is sent to the whole room. */
  myOptionId: number | null;
  createdAt: string;
  /** The higher one of two states of the same poll is the latest. */
  version: number;
}

export interface IMeetingQuestion {
  id: number;
  userId: number;
  fullName: string;
  avatar: string | null;
  content: string;
  answered: boolean;
  /** Only hosts get hidden questions. */
  hidden: boolean;
  upvoteCount: number;
  /** Null in what is sent to the whole room. */
  upvotedByMe: boolean | null;
  createdAt: string;
  /** The higher one of two states of the same question is the latest. */
  version: number;
}

export interface IBreakoutMember {
  userId: number;
  fullName: string;
  avatar: string | null;
}

/** A breakout room to go to. */
export interface IBreakoutTarget {
  id: number;
  name: string;
  endsAt: string | null;
}

export interface IBreakoutRoom extends IBreakoutTarget {
  /** People have been told to go back, nobody can enter any more. */
  closing: boolean;
  members: IBreakoutMember[];
}

/** Somebody to call. */
export type ICallee = Pick<IUserBrief, "id" | "fullName" | "avatar">;
