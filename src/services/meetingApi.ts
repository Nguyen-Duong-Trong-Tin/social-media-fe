import type {
  IBreakoutRoom,
  IGuestAdmission,
  IGuestRequest,
  IMeeting,
  IMeetingAttendance,
  IMeetingCreate,
  IMeetingDetail,
  IMeetingFind,
  IMeetingInvitee,
  IMeetingJoin,
  IMeetingJoinRequest,
  IMeetingPublicInfo,
  IMeetingMessage,
  IMeetingNotes,
  IMeetingPoll,
  IMeetingPollCreate,
  IMeetingQuestion,
  IMeetingRecording,
  IMeetingSession,
  IMeetingUpdate,
  IPage,
  IPageParams,
  IPlaybackUrl,
  ITranscriptSegment,
  ITranscriptSegmentCreate,
  MeetingTrackSource,
} from "@/interfaces/meeting.interface";

import { http, unwrap } from "./http";

const BASE = "/v1/meetings";

/* Meeting */

export const createMeeting = (dto: IMeetingCreate) =>
  unwrap<IMeeting>(http.post(BASE, dto));

export const findMeetings = (params: IMeetingFind) =>
  unwrap<IPage<IMeeting>>(http.get(BASE, { params }));

export const getMeeting = (code: string) =>
  unwrap<IMeetingDetail>(http.get(`${BASE}/${code}`));

export const updateMeeting = (code: string, dto: IMeetingUpdate) =>
  unwrap<IMeeting>(http.patch(`${BASE}/${code}`, dto));

export const deleteMeeting = (code: string) =>
  unwrap<null>(http.delete(`${BASE}/${code}`));

export const joinMeeting = (code: string) =>
  unwrap<IMeetingJoin>(http.post(`${BASE}/${code}/join`));

export const endMeeting = (code: string) =>
  unwrap<null>(http.post(`${BASE}/${code}/end`));

/* Sessions and attendance */

export const getMeetingSessions = (code: string) =>
  unwrap<IMeetingSession[]>(http.get(`${BASE}/${code}/sessions`));

export const findGroupSessions = (groupId: number, params?: IPageParams) =>
  unwrap<IPage<IMeetingSession>>(
    http.get("/v1/meeting-sessions", { params: { groupId, ...params } }),
  );

export const getAttendance = (code: string, sessionId: number) =>
  unwrap<IMeetingAttendance[]>(
    http.get(`${BASE}/${code}/sessions/${sessionId}/attendance`),
  );

/** The name comes from the Content-Disposition header. */
const getFile = async (url: string, fallbackName: string) => {
  const response = await http.get<Blob>(url, { responseType: "blob" });
  const disposition = String(response.headers["content-disposition"] ?? "");
  const name = /filename="?([^";]+)"?/.exec(disposition)?.[1];
  return new File([response.data], name ?? fallbackName, {
    type: response.data.type,
  });
};

export const exportAttendance = (code: string, sessionId: number) =>
  getFile(
    `${BASE}/${code}/sessions/${sessionId}/attendance/export`,
    `diem-danh-${code}.csv`,
  );

/* Waiting room */

export const createJoinRequest = (code: string) =>
  unwrap<IMeetingJoinRequest>(http.post(`${BASE}/${code}/join-requests`));

export const getMyJoinRequest = (code: string) =>
  unwrap<IMeetingJoinRequest | null>(
    http.get(`${BASE}/${code}/join-requests/me`),
  );

export const cancelJoinRequest = (code: string) =>
  unwrap<null>(http.delete(`${BASE}/${code}/join-requests/me`));

export const getJoinRequests = (code: string) =>
  unwrap<IMeetingJoinRequest[]>(http.get(`${BASE}/${code}/join-requests`));

export const approveJoinRequest = (code: string, userId: number) =>
  unwrap<IMeetingJoinRequest>(
    http.post(`${BASE}/${code}/join-requests/${userId}/approve`),
  );

export const denyJoinRequest = (code: string, userId: number) =>
  unwrap<IMeetingJoinRequest>(
    http.post(`${BASE}/${code}/join-requests/${userId}/deny`),
  );

export const approveAllJoinRequests = (code: string) =>
  unwrap<IMeetingJoinRequest[]>(
    http.post(`${BASE}/${code}/join-requests/approve-all`),
  );

/* Host controls */

export const muteParticipant = (
  code: string,
  userId: number,
  source: MeetingTrackSource = "MICROPHONE",
) =>
  unwrap<null>(
    http.post(`${BASE}/${code}/participants/${userId}/mute`, { source }),
  );

export const muteAll = (code: string) =>
  unwrap<null>(http.post(`${BASE}/${code}/mute-all`));

export const removeParticipant = (code: string, userId: number) =>
  unwrap<null>(http.post(`${BASE}/${code}/participants/${userId}/remove`));

export const addCoHost = (code: string, userId: number) =>
  unwrap<null>(http.put(`${BASE}/${code}/co-hosts/${userId}`));

export const removeCoHost = (code: string, userId: number) =>
  unwrap<null>(http.delete(`${BASE}/${code}/co-hosts/${userId}`));

export const setHand = (code: string, raised: boolean) =>
  unwrap<null>(http.post(`${BASE}/${code}/hand`, { raised }));

export const lowerHand = (code: string, userId: number) =>
  unwrap<null>(http.post(`${BASE}/${code}/participants/${userId}/lower-hand`));

export const lowerAllHands = (code: string) =>
  unwrap<null>(http.post(`${BASE}/${code}/lower-all-hands`));

/* Invitations and calls */

export const inviteToMeeting = (
  code: string,
  dto: { userIds?: number[]; emails?: string[] },
) => unwrap<IMeetingInvitee[]>(http.post(`${BASE}/${code}/invitations`, dto));

export const getInvitees = (code: string) =>
  unwrap<IMeetingInvitee[]>(http.get(`${BASE}/${code}/invitees`));

export const removeInvitee = (code: string, userId: number) =>
  unwrap<null>(http.delete(`${BASE}/${code}/invitees/${userId}`));

export const createInstantCall = (dto: { userIds: number[]; title?: string }) =>
  unwrap<IMeeting>(http.post(`${BASE}/instant-call`, dto));

export const ringUsers = (code: string, userIds: number[]) =>
  unwrap<null>(http.post(`${BASE}/${code}/ring`, { userIds }));

/** Without userIds, stops calling everyone the caller is calling. */
export const cancelRing = (code: string, userIds?: number[]) =>
  unwrap<null>(http.post(`${BASE}/${code}/ring/cancel`, { userIds }));

export const declineRing = (code: string) =>
  unwrap<null>(http.post(`${BASE}/${code}/ring/decline`));

/* Chat */

export const getMeetingMessages = (code: string) =>
  unwrap<IMeetingMessage[]>(
    http.get(`${BASE}/${code}/messages`, { params: { limit: 200 } }),
  );

export const sendMeetingMessage = (code: string, content: string) =>
  unwrap<IMeetingMessage>(http.post(`${BASE}/${code}/messages`, { content }));

export const deleteMeetingMessage = (code: string, id: number) =>
  unwrap<null>(http.delete(`${BASE}/${code}/messages/${id}`));

/* Recordings */

export const startRecording = (code: string) =>
  unwrap<IMeetingRecording>(http.post(`${BASE}/${code}/recordings`));

export const stopRecording = (code: string) =>
  unwrap<IMeetingRecording>(http.post(`${BASE}/${code}/recordings/stop`));

export const getMeetingRecordings = (code: string, sessionId?: number) =>
  unwrap<IMeetingRecording[]>(
    http.get(`${BASE}/${code}/recordings`, { params: { sessionId } }),
  );

export const getRecordingPlaybackUrl = (id: number, download = false) =>
  unwrap<IPlaybackUrl>(
    http.get(`/v1/meeting-recordings/${id}/playback-url`, {
      params: { download },
    }),
  );

export const deleteRecording = (id: number) =>
  unwrap<null>(http.delete(`/v1/meeting-recordings/${id}`));

/* Captions, transcript and notes */

export const setCaptions = (code: string, enabled: boolean) =>
  unwrap<null>(http.post(`${BASE}/${code}/captions`, { enabled }));

export const startTranscript = (code: string) =>
  unwrap<null>(http.post(`${BASE}/${code}/transcript/start`));

export const stopTranscript = (code: string) =>
  unwrap<null>(http.post(`${BASE}/${code}/transcript/stop`));

export const sendTranscriptSegments = (
  code: string,
  segments: ITranscriptSegmentCreate[],
) =>
  unwrap<null>(http.post(`${BASE}/${code}/transcript-segments`, { segments }));

export const getTranscript = (code: string, sessionId: number) =>
  unwrap<ITranscriptSegment[]>(
    http.get(`${BASE}/${code}/sessions/${sessionId}/transcript`),
  );

export const exportTranscript = (code: string, sessionId: number) =>
  getFile(
    `${BASE}/${code}/sessions/${sessionId}/transcript/export`,
    `ban-chep-loi-${code}.txt`,
  );

export const enableNotes = (code: string) =>
  unwrap<null>(http.post(`${BASE}/${code}/notes/enable`));

/** Null when nobody asked for notes of that session. */
export const getNotes = (code: string, sessionId: number) =>
  unwrap<IMeetingNotes | null>(
    http.get(`${BASE}/${code}/sessions/${sessionId}/notes`),
  );

export const generateNotes = (code: string, sessionId: number) =>
  unwrap<IMeetingNotes>(
    http.post(`${BASE}/${code}/sessions/${sessionId}/notes`),
  );

/* Polls and questions */

export const getPolls = (code: string) =>
  unwrap<IMeetingPoll[]>(http.get(`${BASE}/${code}/polls`));

export const createPoll = (code: string, poll: IMeetingPollCreate) =>
  unwrap<IMeetingPoll>(http.post(`${BASE}/${code}/polls`, poll));

export const votePoll = (code: string, id: number, optionId: number) =>
  unwrap<IMeetingPoll>(
    http.post(`${BASE}/${code}/polls/${id}/vote`, { optionId }),
  );

export const closePoll = (code: string, id: number) =>
  unwrap<IMeetingPoll>(http.post(`${BASE}/${code}/polls/${id}/close`));

export const deletePoll = (code: string, id: number) =>
  unwrap<null>(http.delete(`${BASE}/${code}/polls/${id}`));

export const exportPolls = (code: string, sessionId: number) =>
  getFile(
    `${BASE}/${code}/sessions/${sessionId}/polls/export`,
    `binh-chon-${code}.csv`,
  );

export const getQuestions = (code: string) =>
  unwrap<IMeetingQuestion[]>(http.get(`${BASE}/${code}/questions`));

export const askQuestion = (code: string, content: string) =>
  unwrap<IMeetingQuestion>(http.post(`${BASE}/${code}/questions`, { content }));

/** Upvotes, or takes the upvote back. */
export const toggleQuestionUpvote = (code: string, id: number) =>
  unwrap<IMeetingQuestion>(http.post(`${BASE}/${code}/questions/${id}/upvote`));

export const setQuestionAnswered = (code: string, id: number, value: boolean) =>
  unwrap<IMeetingQuestion>(
    http.post(`${BASE}/${code}/questions/${id}/answered`, { value }),
  );

export const setQuestionHidden = (code: string, id: number, value: boolean) =>
  unwrap<IMeetingQuestion>(
    http.post(`${BASE}/${code}/questions/${id}/hide`, { value }),
  );

export const deleteQuestion = (code: string, id: number) =>
  unwrap<null>(http.delete(`${BASE}/${code}/questions/${id}`));

/** Suggests how to split the people in the main room. Nothing is saved. */
export const shuffleBreakouts = (code: string, roomCount: number) =>
  unwrap<Pick<IBreakoutRoom, "name" | "members">[]>(
    http.post(`${BASE}/${code}/breakouts/shuffle`, { roomCount }),
  );

export const openBreakouts = (
  code: string,
  rooms: { name: string; userIds: number[] }[],
  durationMinutes: number | null,
) =>
  unwrap<IBreakoutRoom[]>(
    http.post(`${BASE}/${code}/breakouts`, { rooms, durationMinutes }),
  );

export const getBreakouts = (code: string) =>
  unwrap<IBreakoutRoom[]>(http.get(`${BASE}/${code}/breakouts`));

export const joinBreakout = (code: string, id: number) =>
  unwrap<IMeetingJoin>(http.post(`${BASE}/${code}/breakouts/${id}/join`));

export const closeBreakouts = (code: string) =>
  unwrap<null>(http.post(`${BASE}/${code}/breakouts/close`));

export const askBreakoutHelp = (code: string) =>
  unwrap<null>(http.post(`${BASE}/${code}/breakouts/help`));

/* Guests, who have no account but a secret key */

export const getMeetingPublicInfo = (code: string) =>
  unwrap<IMeetingPublicInfo>(http.get(`${BASE}/${code}/public-info`));

export const createGuestRequest = (code: string, displayName: string) =>
  unwrap<IGuestAdmission>(
    http.post(`${BASE}/${code}/guest-requests`, { displayName }),
  );

export const getGuestRequest = (code: string, guestKey: string) =>
  unwrap<IGuestAdmission>(
    http.get(`${BASE}/${code}/guest-requests/${guestKey}`),
  );

export const cancelGuestRequest = (code: string, guestKey: string) =>
  unwrap<null>(http.delete(`${BASE}/${code}/guest-requests/${guestKey}`));

/* The same guests, for the hosts */

export const getGuestRequests = (code: string) =>
  unwrap<IGuestRequest[]>(http.get(`${BASE}/${code}/guest-requests`));

export const approveGuest = (code: string, id: number) =>
  unwrap<IGuestRequest>(
    http.post(`${BASE}/${code}/guest-requests/${id}/approve`),
  );

export const denyGuest = (code: string, id: number) =>
  unwrap<IGuestRequest>(http.post(`${BASE}/${code}/guest-requests/${id}/deny`));

export const muteGuest = (
  code: string,
  id: number,
  source: MeetingTrackSource,
) =>
  unwrap<null>(
    http.post(`${BASE}/${code}/guest-requests/${id}/mute`, { source }),
  );

export const removeGuest = (code: string, id: number) =>
  unwrap<null>(http.post(`${BASE}/${code}/guest-requests/${id}/remove`));
