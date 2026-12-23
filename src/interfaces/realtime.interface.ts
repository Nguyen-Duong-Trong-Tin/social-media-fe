import type { IFriendRequest } from "./friend.interface";
import type { IUserBrief, MeetingAdmissionStatus } from "./meeting.interface";

type NoData = Record<string, never>;

/** Data of every event the backend sends to /user/queue/meetings. */
export interface IMeetingEventData {
  MEETING_STARTED: {
    title: string;
    groupId: number | null;
    groupName: string | null;
    startedByName: string;
    sessionId: number;
  };
  MEETING_ENDED: { title: string };
  JOIN_REQUEST_CREATED: {
    /** Null for a guest. */
    userId: number | null;
    fullName: string;
    avatar: string | null;
    requestedAt: string;
    guest: boolean;
    guestRequestId: number | null;
  };
  /** Either the user or the guest request is null, also below. */
  JOIN_REQUEST_CANCELED: {
    userId: number | null;
    guestRequestId: number | null;
  };
  JOIN_REQUEST_RESOLVED: {
    userId: number | null;
    guestRequestId: number | null;
    status: MeetingAdmissionStatus;
    resolvedByName: string;
  };
  JOIN_REQUEST_APPROVED: NoData;
  JOIN_REQUEST_DENIED: NoData;
  MEETING_INVITED: {
    title: string;
    scheduledStartAt: string | null;
    invitedByName: string;
  };
  MEETING_REMINDER: { title: string; scheduledStartAt: string };
  RING: {
    callerId: number;
    callerName: string;
    callerAvatar: string | null;
    title: string;
  };
  RING_CANCELED: NoData;
  RING_DECLINED: { userId: number; fullName: string };
  RECORDING_READY: {
    recordingId: number;
    sessionId: number;
    title: string;
    durationSeconds: number;
  };
  NOTES_READY: { sessionId: number; title: string };
  BREAKOUT_ASSIGNED: {
    breakoutId: number;
    name: string;
    endsAt: string | null;
  };
  BREAKOUT_CLOSED: { returnInSeconds: number };
  BREAKOUT_HELP_REQUESTED: {
    breakoutId: number;
    breakoutName: string;
    userId: number;
    fullName: string;
  };
}

export type MeetingEventType = keyof IMeetingEventData;

/** Checking `type` narrows `data`. */
export type MeetingEvent<T extends MeetingEventType = MeetingEventType> = {
  [K in T]: {
    type: K;
    meetingCode: string;
    data: IMeetingEventData[K];
    sentAt: string;
  };
}[T];

/** Data of every event the backend sends to /user/queue/social. */
export interface ISocialEventData {
  FRIEND_REQUEST_RECEIVED: { request: IFriendRequest };
  /** userId is the sender, who changed their mind. */
  FRIEND_REQUEST_CANCELED: { requestId: number; userId: number };
  FRIEND_REQUEST_ACCEPTED: { user: IUserBrief; mutualFriendCount: number };
}

export type SocialEventType = keyof ISocialEventData;

/** Checking `type` narrows `data`. */
export type SocialEvent<T extends SocialEventType = SocialEventType> = {
  [K in T]: {
    type: K;
    data: ISocialEventData[K];
    sentAt: string;
  };
}[T];
