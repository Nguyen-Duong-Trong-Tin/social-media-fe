import { useRoomContext } from "@livekit/components-react";
import { RoomEvent } from "livekit-client";
import type { RemoteParticipant } from "livekit-client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { toast } from "react-toastify";

import { useAuth } from "@/contexts/AuthContext";
import type {
  IMeetingPoll,
  IMeetingPollCreate,
  IMeetingQuestion,
} from "@/interfaces/meeting.interface";
import {
  askQuestion,
  closePoll,
  createPoll,
  deletePoll,
  deleteQuestion,
  getPolls,
  getQuestions,
  setQuestionAnswered,
  setQuestionHidden,
  toggleQuestionUpvote,
  votePoll,
} from "@/services/meetingApi";

import { decodeData } from "../../utils/roomData";
import { useMyMeetingRole } from "../hooks/useMyMeetingRole";
import { useVersionedItems } from "../hooks/useVersionedItems";
import { useMeetingUi } from "../MeetingUiContext";

type PollData =
  | { type: "POLL_UPDATED"; data: IMeetingPoll }
  | { type: "POLL_DELETED"; data: { id: number } };

type QuestionData =
  | { type: "QUESTION_UPDATED"; data: IMeetingQuestion }
  | { type: "QUESTION_DELETED"; data: { id: number } };

interface ActivitiesValue {
  /** Oldest first. */
  polls: IMeetingPoll[];
  /** Oldest first, with the hidden ones for hosts only. */
  questions: IMeetingQuestion[];
  /** Appeared since their panel was last open. */
  newPolls: number;
  newQuestions: number;
  addPoll: (poll: IMeetingPollCreate) => Promise<void>;
  vote: (id: number, optionId: number) => Promise<void>;
  close: (id: number) => Promise<void>;
  removePoll: (id: number) => Promise<void>;
  ask: (content: string) => Promise<void>;
  toggleUpvote: (id: number) => Promise<void>;
  setAnswered: (id: number, answered: boolean) => Promise<void>;
  setHidden: (id: number, hidden: boolean) => Promise<void>;
  removeQuestion: (id: number) => Promise<void>;
}

const ActivitiesContext = createContext<ActivitiesValue | undefined>(undefined);

// What is sent to the whole room does not tell what I chose
const keepMyVote = (poll: IMeetingPoll, mine: IMeetingPoll) => ({
  ...poll,
  myOptionId: mine.myOptionId,
});
const keepMyUpvote = (question: IMeetingQuestion, mine: IMeetingQuestion) => ({
  ...question,
  upvotedByMe: mine.upvotedByMe,
});

/** Polls and questions of the meeting. */
export function ActivitiesProvider({ children }: { children: ReactNode }) {
  const room = useRoomContext();
  const { currentUser } = useAuth();
  const { code, panel, setPanel, isGuest } = useMeetingUi();
  const { canModerate } = useMyMeetingRole();
  const {
    items: polls,
    merge: mergePolls,
    drop: dropPoll,
    load: loadPolls,
  } = useVersionedItems(keepMyVote);
  const {
    items: questions,
    merge: mergeQuestions,
    drop: dropQuestion,
    load: loadQuestions,
  } = useVersionedItems(keepMyUpvote);
  const [newPolls, setNewPolls] = useState(0);
  const [newQuestions, setNewQuestions] = useState(0);
  const latestPanel = useRef(panel);
  const isLoaded = useRef(false);
  const myId = currentUser?.id;

  useEffect(() => {
    latestPanel.current = panel;
    if (panel === "polls") setNewPolls(0);
    if (panel === "questions") setNewQuestions(0);
  }, [panel]);

  const announcePolls = useCallback(
    (added: IMeetingPoll[]) => {
      const count = added.filter(
        ({ createdById, status, myOptionId }) =>
          createdById !== myId && status === "OPEN" && !myOptionId,
      ).length;
      if (!count || latestPanel.current === "polls") return;

      setNewPolls((old) => old + count);
      // Those who come later only see the badge
      if (!isLoaded.current) return;
      toast.info("Có cuộc thăm dò mới", {
        toastId: "new-poll",
        onClick: () => setPanel("polls"),
      });
    },
    [myId, setPanel],
  );

  const announceQuestions = useCallback(
    (added: IMeetingQuestion[]) => {
      const count = added.filter(({ userId }) => userId !== myId).length;
      if (isLoaded.current && latestPanel.current !== "questions") {
        setNewQuestions((old) => old + count);
      }
    },
    [myId],
  );

  useEffect(() => {
    if (isGuest) return;

    let ignore = false;
    const reloadPolls = async () => {
      const added = await loadPolls(() => getPolls(code));
      if (!ignore) announcePolls(added);
    };
    const reloadQuestions = async () => {
      const added = await loadQuestions(() => getQuestions(code));
      if (!ignore) announceQuestions(added);
    };
    const load = async () => {
      // What is missing then comes with the next change or connection
      await Promise.allSettled([reloadPolls(), reloadQuestions()]);
      if (!ignore) isLoaded.current = true;
    };

    const handlePoll = (event: PollData | null) => {
      if (event?.type === "POLL_DELETED") dropPoll(event.data.id);
      if (event?.type !== "POLL_UPDATED") return;

      const { showResults, status } = event.data;
      if (canModerate && !showResults && status === "OPEN") {
        // The room is not told the results, but hosts may ask for them
        reloadPolls().catch(() => undefined);
      } else {
        announcePolls(mergePolls([event.data], false));
      }
    };

    const handleQuestion = (event: QuestionData | null) => {
      if (event?.type === "QUESTION_DELETED") dropQuestion(event.data.id);
      if (event?.type !== "QUESTION_UPDATED") return;

      const { id, hidden, version } = event.data;
      if (!hidden) {
        announceQuestions(mergeQuestions([event.data], false));
      } else if (canModerate) {
        reloadQuestions().catch(() => undefined);
      } else {
        dropQuestion(id, version);
      }
    };

    const handleData = (
      payload: Uint8Array,
      participant?: RemoteParticipant,
      _kind?: unknown,
      topic?: string,
    ) => {
      // Real ones come from the server: anyone in the room can publish on this topic
      if (participant) return;
      if (topic === "poll") handlePoll(decodeData<PollData>(payload));
      if (topic === "qa") handleQuestion(decodeData<QuestionData>(payload));
    };

    load();
    room.on(RoomEvent.DataReceived, handleData);
    // Changes made while the connection was down
    room.on(RoomEvent.Connected, load);
    room.on(RoomEvent.Reconnected, load);
    return () => {
      ignore = true;
      room.off(RoomEvent.DataReceived, handleData);
      room.off(RoomEvent.Connected, load);
      room.off(RoomEvent.Reconnected, load);
    };
  }, [
    room,
    code,
    isGuest,
    canModerate,
    loadPolls,
    mergePolls,
    dropPoll,
    announcePolls,
    loadQuestions,
    mergeQuestions,
    dropQuestion,
    announceQuestions,
  ]);

  const value = useMemo(() => {
    const showPoll = async (request: Promise<IMeetingPoll>) => {
      mergePolls([await request], true);
    };
    const showQuestion = async (request: Promise<IMeetingQuestion>) => {
      mergeQuestions([await request], true);
    };
    return {
      polls,
      questions,
      newPolls,
      newQuestions,
      addPoll: (poll: IMeetingPollCreate) => showPoll(createPoll(code, poll)),
      vote: (id: number, optionId: number) =>
        showPoll(votePoll(code, id, optionId)),
      close: (id: number) => showPoll(closePoll(code, id)),
      removePoll: async (id: number) => {
        await deletePoll(code, id);
        dropPoll(id);
      },
      ask: (content: string) => showQuestion(askQuestion(code, content)),
      toggleUpvote: (id: number) =>
        showQuestion(toggleQuestionUpvote(code, id)),
      setAnswered: (id: number, answered: boolean) =>
        showQuestion(setQuestionAnswered(code, id, answered)),
      setHidden: (id: number, hidden: boolean) =>
        showQuestion(setQuestionHidden(code, id, hidden)),
      removeQuestion: async (id: number) => {
        await deleteQuestion(code, id);
        dropQuestion(id);
      },
    };
  }, [
    code,
    polls,
    questions,
    newPolls,
    newQuestions,
    mergePolls,
    dropPoll,
    mergeQuestions,
    dropQuestion,
  ]);

  return (
    <ActivitiesContext.Provider value={value}>
      {children}
    </ActivitiesContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useActivities = () => {
  const context = useContext(ActivitiesContext);
  if (!context) {
    throw new Error("useActivities must be used within ActivitiesProvider");
  }
  return context;
};
