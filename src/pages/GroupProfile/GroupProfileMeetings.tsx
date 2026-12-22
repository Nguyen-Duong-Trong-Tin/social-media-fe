import {
  CalendarOutlined,
  LinkOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";
import { Button, ConfigProvider, Result, Spin, Table, Tooltip } from "antd";
import type { TableProps } from "antd";
import axios from "axios";
import dayjs from "dayjs";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";

import { formatDuration } from "@/helpers/duration";
import { downloadFile } from "@/helpers/file";
import { useMeetingEvent } from "@/hooks/useMeetingEvent";
import type {
  IMeeting,
  IMeetingSession,
  IMyGroup,
  IPage,
} from "@/interfaces/meeting.interface";
import AttendanceModal from "@/pages/Meet/components/AttendanceModal";
import MeetingLinkModal from "@/pages/Meet/components/MeetingLinkModal";
import MeetingList from "@/pages/Meet/components/MeetingList";
import MeetingNotesModal from "@/pages/Meet/components/MeetingNotesModal";
import MeetingRecordingsModal from "@/pages/Meet/components/MeetingRecordingsModal";
import MeetingTranscriptModal from "@/pages/Meet/components/MeetingTranscriptModal";
import ScheduleMeetingModal from "@/pages/Meet/components/ScheduleMeetingModal";
import { getMeetingErrorMessage } from "@/pages/Meet/utils/meetingError";
import { getGroupBySlug } from "@/services/groupApi";
import {
  createMeeting,
  exportPolls,
  findGroupSessions,
  findMeetings,
} from "@/services/meetingApi";

const SESSIONS_PER_PAGE = 10;
const JOIN_EARLY_MINUTES = 10;
const CLOCK_MS = 30000;

const canJoin = ({ live, scheduledStartAt }: IMeeting) =>
  live ||
  !scheduledStartAt ||
  dayjs().isAfter(dayjs(scheduledStartAt).subtract(JOIN_EARLY_MINUTES, "minute"));

/**
 * Meetings of the group in the URL. Loads the group from the Java backend by
 * itself: the rest of the page still uses the old one, with other ids.
 */
function GroupProfileMeetings() {
  const { slug = "" } = useParams();
  const [group, setGroup] = useState<IMyGroup | null>(null);
  const [error, setError] = useState<"missing" | "failed" | null>(null);

  useEffect(() => {
    let ignore = false;
    setGroup(null);
    setError(null);
    getGroupBySlug(slug)
      .then((loaded) => {
        if (!ignore) setGroup(loaded);
      })
      .catch((reason: unknown) => {
        if (ignore) return;
        const isMissing =
          axios.isAxiosError(reason) && reason.response?.status === 404;
        setError(isMissing ? "missing" : "failed");
      });
    return () => {
      ignore = true;
    };
  }, [slug]);

  if (error) {
    return (
      <Result
        status="info"
        title={
          error === "missing"
            ? "Nhóm này chưa có trên hệ thống mới. Hãy liên hệ quản trị viên."
            : "Không tải được cuộc họp của nhóm. Hãy thử tải lại trang."
        }
      />
    );
  }
  if (!group) return <Spin className="mt-10 w-full" />;
  if (group.myStatus !== "APPROVED") {
    return (
      <Result
        status="info"
        title="Bạn cần là thành viên của nhóm để xem các cuộc họp"
      />
    );
  }
  return (
    <ConfigProvider theme={{ token: { colorPrimary: "#1a73e8" } }}>
      <GroupMeetings key={group.id} group={group} />
    </ConfigProvider>
  );
}

function GroupMeetings({ group }: { group: IMyGroup }) {
  const navigate = useNavigate();
  const { id: groupId, myRole } = group;
  const isManager = myRole === "OWNER" || myRole === "TEACHER";
  const [live, setLive] = useState<IMeeting[]>([]);
  const [upcoming, setUpcoming] = useState<IMeeting[]>([]);
  const [sessions, setSessions] = useState<IPage<IMeetingSession> | null>(null);
  const [page, setPage] = useState(0);
  const [creating, setCreating] = useState(false);
  const [isScheduling, setIsScheduling] = useState(false);
  const [linkCode, setLinkCode] = useState<string | null>(null);
  const [attended, setAttended] = useState<IMeetingSession | null>(null);
  const [recorded, setRecorded] = useState<IMeetingSession | null>(null);
  const [transcribed, setTranscribed] = useState<IMeetingSession | null>(null);
  const [noted, setNoted] = useState<IMeetingSession | null>(null);

  const loadMeetings = useCallback(async () => {
    try {
      const [livePage, upcomingPage] = await Promise.all([
        findMeetings({ groupId, scope: "LIVE" }),
        findMeetings({ groupId, scope: "UPCOMING" }),
      ]);
      setLive(livePage.items);
      setUpcoming(upcomingPage.items);
    } catch {
      toast.error("Không tải được cuộc họp của nhóm", {
        toastId: "group-meetings",
      });
    }
  }, [groupId]);

  const loadSessions = useCallback(async () => {
    try {
      setSessions(
        await findGroupSessions(groupId, { page, size: SESSIONS_PER_PAGE }),
      );
    } catch {
      toast.error("Không tải được các buổi đã họp", {
        toastId: "group-sessions",
      });
    }
  }, [groupId, page]);

  useEffect(() => {
    loadMeetings();
  }, [loadMeetings]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useMeetingEvent("MEETING_STARTED", (event) => {
    if (event.data.groupId === groupId) loadMeetings();
  });

  useEffect(() => {
    const handleVisible = () => {
      if (document.visibilityState !== "visible") return;
      loadMeetings();
      loadSessions();
    };
    document.addEventListener("visibilitychange", handleVisible);
    return () =>
      document.removeEventListener("visibilitychange", handleVisible);
  }, [loadMeetings, loadSessions]);

  // Renders again now and then, as joining opens a few minutes before the start
  const [, setTick] = useState(0);
  useEffect(() => {
    const interval = window.setInterval(
      () => setTick((tick) => tick + 1),
      CLOCK_MS,
    );
    return () => window.clearInterval(interval);
  }, []);

  const create = async (onCreated: (meeting: IMeeting) => void) => {
    setCreating(true);
    try {
      onCreated(await createMeeting({ groupId }));
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không tạo được cuộc họp"));
    } finally {
      setCreating(false);
    }
  };

  const handleExportPolls = async ({ meetingCode, id }: IMeetingSession) => {
    try {
      downloadFile(await exportPolls(meetingCode, id));
    } catch {
      toast.error("Không tải được kết quả bình chọn");
    }
  };

  const columns: TableProps<IMeetingSession>["columns"] = [
    {
      title: "Ngày",
      dataIndex: "startedAt",
      render: (startedAt: string) => dayjs(startedAt).format("DD/MM/YYYY"),
    },
    {
      title: "Giờ",
      key: "time",
      render: (_, { startedAt, endedAt }) =>
        `${dayjs(startedAt).format("HH:mm")} – ${
          endedAt ? dayjs(endedAt).format("HH:mm") : "đang họp"
        }`,
    },
    {
      title: "Thời lượng",
      dataIndex: "durationSeconds",
      render: (seconds: number) => formatDuration(seconds),
    },
    { title: "Số người", dataIndex: "participantCount", align: "right" },
    { title: "Tên cuộc họp", dataIndex: "meetingTitle" },
    {
      key: "actions",
      render: (_, session) => (
        <div className="flex justify-end gap-2">
          {session.recordingCount > 0 && (
            <Button size="small" onClick={() => setRecorded(session)}>
              Bản ghi
            </Button>
          )}
          {session.hasTranscript && (
            <Button size="small" onClick={() => setTranscribed(session)}>
              Bản chép lời
            </Button>
          )}
          {(session.hasNotes || (isManager && session.endedAt)) && (
            <Button size="small" onClick={() => setNoted(session)}>
              Ghi chú AI
            </Button>
          )}
          {isManager && session.pollCount > 0 && (
            <Button size="small" onClick={() => handleExportPolls(session)}>
              Kết quả bình chọn
            </Button>
          )}
          {isManager && (
            <Button size="small" onClick={() => setAttended(session)}>
              Điểm danh
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-8 pb-8">
      {live.map((meeting) => (
        <div
          key={meeting.id}
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#e8f0fe] px-5 py-4 text-[#174ea6]"
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="size-2.5 shrink-0 animate-pulse rounded-full bg-[#ea4335]" />
            <span className="min-w-0 break-words">
              Đang họp: <strong>{meeting.title}</strong>
              {meeting.liveStartedAt &&
                ` · bắt đầu lúc ${dayjs(meeting.liveStartedAt).format("HH:mm")}`}
            </span>
          </span>
          <Button
            type="primary"
            icon={<VideoCameraOutlined />}
            onClick={() => navigate(`/meet/${meeting.code}`)}
          >
            Tham gia
          </Button>
        </div>
      ))}

      {isManager && (
        <div className="flex flex-wrap gap-3">
          <Button
            type="primary"
            icon={<VideoCameraOutlined />}
            loading={creating}
            onClick={() =>
              create(({ code }) => navigate(`/meet/${code}?instant=1`))
            }
          >
            Bắt đầu họp ngay
          </Button>
          <Button
            icon={<CalendarOutlined />}
            onClick={() => setIsScheduling(true)}
          >
            Lên lịch
          </Button>
          <Tooltip title="Dùng một link cho cả học kỳ">
            <Button
              icon={<LinkOutlined />}
              disabled={creating}
              onClick={() => create(({ code }) => setLinkCode(code))}
            >
              Tạo link họp cố định
            </Button>
          </Tooltip>
        </div>
      )}

      <section>
        <h3 className="mb-3 text-base font-medium">Sắp tới</h3>
        <MeetingList
          meetings={upcoming}
          canJoin={canJoin}
          onChanged={loadMeetings}
        />
      </section>

      <section>
        <h3 className="mb-3 text-base font-medium">Các buổi đã họp</h3>
        <Table<IMeetingSession>
          rowKey="id"
          size="middle"
          columns={columns}
          loading={!sessions}
          dataSource={sessions?.items}
          scroll={{ x: "max-content" }}
          locale={{ emptyText: "Chưa có buổi họp nào" }}
          pagination={{
            current: page + 1,
            pageSize: SESSIONS_PER_PAGE,
            // The backend tells the number of pages only
            total: (sessions?.totalPages ?? 0) * SESSIONS_PER_PAGE,
            showSizeChanger: false,
            hideOnSinglePage: true,
            onChange: (current) => setPage(current - 1),
          }}
        />
      </section>

      <ScheduleMeetingModal
        open={isScheduling}
        defaultGroupId={groupId}
        onClose={() => setIsScheduling(false)}
        onSaved={loadMeetings}
      />
      <MeetingLinkModal code={linkCode} onClose={() => setLinkCode(null)} />
      <AttendanceModal session={attended} onClose={() => setAttended(null)} />
      <MeetingRecordingsModal
        code={recorded?.meetingCode ?? null}
        sessionId={recorded?.id}
        onClose={() => setRecorded(null)}
      />
      <MeetingTranscriptModal
        code={transcribed?.meetingCode ?? null}
        sessionId={transcribed?.id}
        onClose={() => setTranscribed(null)}
      />
      <MeetingNotesModal
        code={noted?.meetingCode ?? null}
        sessionId={noted?.id}
        canGenerate={isManager}
        onClose={() => setNoted(null)}
      />
    </div>
  );
}

export default GroupProfileMeetings;
