import { Empty } from "antd";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import { useAuth } from "@/contexts/AuthContext";
import type { IMeeting } from "@/interfaces/meeting.interface";
import { deleteMeeting } from "@/services/meetingApi";

import { getMeetingErrorMessage } from "../utils/meetingError";
import MeetingListItem from "./MeetingListItem";
import MeetingNotesModal from "./MeetingNotesModal";
import MeetingRecordingsModal from "./MeetingRecordingsModal";
import MeetingTranscriptModal from "./MeetingTranscriptModal";
import ScheduleMeetingModal from "./ScheduleMeetingModal";

interface MeetingListProps {
  meetings: IMeeting[];
  /** Everything can be joined when missing. */
  canJoin?: (meeting: IMeeting) => boolean;
  /** A meeting was edited or deleted. */
  onChanged: () => Promise<void>;
}

/** Meetings to join, which their host can also edit and delete. */
function MeetingList({ meetings, canJoin, onChanged }: MeetingListProps) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [edited, setEdited] = useState<IMeeting | null>(null);
  const [recordedCode, setRecordedCode] = useState<string | null>(null);
  const [transcriptCode, setTranscriptCode] = useState<string | null>(null);
  const [notesCode, setNotesCode] = useState<string | null>(null);

  const handleDelete = async (meeting: IMeeting) => {
    try {
      await deleteMeeting(meeting.code);
      toast.success("Đã xoá cuộc họp");
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không xoá được cuộc họp"));
    }
    await onChanged();
  };

  return (
    <>
      {meetings.length ? (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {meetings.map((meeting) => (
            <MeetingListItem
              key={meeting.id}
              meeting={meeting}
              isHost={meeting.hostId === currentUser?.id}
              canJoin={canJoin?.(meeting) ?? true}
              onJoin={() => navigate(`/meet/${meeting.code}`)}
              onShowRecordings={() => setRecordedCode(meeting.code)}
              onShowTranscript={() => setTranscriptCode(meeting.code)}
              onShowNotes={() => setNotesCode(meeting.code)}
              onEdit={() => {
                setEdited(meeting);
                setIsEditing(true);
              }}
              onDelete={() => handleDelete(meeting)}
            />
          ))}
        </ul>
      ) : (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Chưa có cuộc họp nào"
        />
      )}
      <ScheduleMeetingModal
        open={isEditing}
        meeting={edited}
        onClose={() => setIsEditing(false)}
        onSaved={onChanged}
      />
      <MeetingRecordingsModal
        code={recordedCode}
        onClose={() => setRecordedCode(null)}
      />
      <MeetingTranscriptModal
        code={transcriptCode}
        onClose={() => setTranscriptCode(null)}
      />
      <MeetingNotesModal
        code={notesCode}
        canGenerate
        onClose={() => setNotesCode(null)}
      />
    </>
  );
}

export default MeetingList;
