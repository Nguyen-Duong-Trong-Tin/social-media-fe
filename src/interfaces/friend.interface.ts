import type { IUserBrief } from "./meeting.interface";

/** BLOCKED: I blocked them. When they blocked me, the backend answers 404. */
export type RelationshipStatus =
  | "SELF"
  | "NONE"
  | "REQUEST_SENT"
  | "REQUEST_RECEIVED"
  | "FRIENDS"
  | "BLOCKED";

export type FriendSuggestionReason =
  | "MUTUAL_FRIENDS"
  | "SAME_GROUP"
  | "NEW_MEMBER";

export interface IRelationship {
  userId: number;
  status: RelationshipStatus;
  /** Only while a request is pending. */
  requestId: number | null;
  mutualFriendCount: number;
  friendCount: number;
}

export interface IFriend {
  user: IUserBrief;
  mutualFriendCount: number;
  friendsSince: string;
}

export interface IFriendRequest {
  id: number;
  /** The other person: the sender of a received request, the receiver of a sent one. */
  user: IUserBrief;
  mutualFriendCount: number;
  createdAt: string;
}

export interface IFriendRequestCount {
  received: number;
}

export interface IFriendSuggestion {
  user: IUserBrief;
  mutualFriendCount: number;
  commonGroupCount: number;
  reason: FriendSuggestionReason;
  /** At most 3. */
  mutualFriendsPreview: IUserBrief[];
}

export interface IBlockedUser {
  user: IUserBrief;
  blockedAt: string;
}

export interface IUserProfile extends IUserBrief {
  coverPhoto: string | null;
  bio: string | null;
  createdAt: string;
  friendCount: number;
  mutualFriendCount: number;
  relationship: IRelationship;
}
