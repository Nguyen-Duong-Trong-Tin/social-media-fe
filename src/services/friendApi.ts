import type {
  IBlockedUser,
  IFriend,
  IFriendRequest,
  IFriendRequestCount,
  IFriendSuggestion,
  IRelationship,
} from "@/interfaces/friend.interface";
import type {
  IPage,
  IPageParams,
  IUserBrief,
} from "@/interfaces/meeting.interface";

import { http, unwrap } from "./http";

const FRIENDS = "/v1/friends";
const REQUESTS = "/v1/friend-requests";
const BLOCKS = "/v1/blocks";

export interface IFriendFind extends IPageParams {
  /** The current user when missing. */
  userId?: number;
  keyword?: string;
}

export const getFriends = (params: IFriendFind = {}) =>
  unwrap<IPage<IFriend>>(http.get(FRIENDS, { params }));

export const unfriend = (userId: number) =>
  unwrap<null>(http.delete(`${FRIENDS}/${userId}`));

export const getMutualFriends = (userId: number, params: IPageParams = {}) =>
  unwrap<IPage<IUserBrief>>(http.get(`${FRIENDS}/mutual/${userId}`, { params }));

export const getRelationship = (userId: number) =>
  unwrap<IRelationship>(http.get(`${FRIENDS}/relationship/${userId}`));

/** At most 50 users. Those who are blocked, in either direction, are missing from the result. */
export const getRelationships = (userIds: number[]) =>
  unwrap<IRelationship[]>(
    http.get(`${FRIENDS}/relationships`, {
      params: { userIds: userIds.join(",") },
    }),
  );

export const getReceivedRequests = (params: IPageParams = {}) =>
  unwrap<IPage<IFriendRequest>>(http.get(`${REQUESTS}/received`, { params }));

export const getSentRequests = (params: IPageParams = {}) =>
  unwrap<IPage<IFriendRequest>>(http.get(`${REQUESTS}/sent`, { params }));

export const getRequestCount = () =>
  unwrap<IFriendRequestCount>(http.get(`${REQUESTS}/count`));

/** Accepts the request of the other user when there is one. */
export const sendFriendRequest = (userId: number) =>
  unwrap<IRelationship>(http.post(REQUESTS, { userId }));

export const cancelFriendRequest = (id: number) =>
  unwrap<null>(http.delete(`${REQUESTS}/${id}`));

export const acceptFriendRequest = (id: number) =>
  unwrap<IRelationship>(http.post(`${REQUESTS}/${id}/accept`));

export const declineFriendRequest = (id: number) =>
  unwrap<null>(http.post(`${REQUESTS}/${id}/decline`));

/** 50 at most. */
export const getSuggestions = (limit = 20) =>
  unwrap<IFriendSuggestion[]>(
    http.get(`${FRIENDS}/suggestions`, { params: { limit } }),
  );

export const dismissSuggestion = (userId: number) =>
  unwrap<null>(http.post(`${FRIENDS}/suggestions/${userId}/dismiss`));

export const getBlockedUsers = (params: IPageParams = {}) =>
  unwrap<IPage<IBlockedUser>>(http.get(BLOCKS, { params }));

export const blockUser = (userId: number) =>
  unwrap<null>(http.post(BLOCKS, { userId }));

export const unblockUser = (userId: number) =>
  unwrap<null>(http.delete(`${BLOCKS}/${userId}`));
