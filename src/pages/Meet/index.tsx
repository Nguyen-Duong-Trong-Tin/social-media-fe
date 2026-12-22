import {
  CalendarOutlined,
  LinkOutlined,
  PlusOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";
import { Button, ConfigProvider, Dropdown, Empty, Input, Spin } from "antd";
import { Keyboard } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import { useAuth } from "@/contexts/AuthContext";
import { useMeetingEvent } from "@/hooks/useMeetingEvent";
import type { IMeeting } from "@/interfaces/meeting.interface";
import {
  createMeeting,
  deleteMeeting,
  findMeetings,
} from "@/services/meetingApi";

import MeetingLinkModal from "./components/MeetingLinkModal";
import MeetingListItem from "./components/MeetingListItem";
import ScheduleMeetingModal from "./components/ScheduleMeetingModal";
import { normalizeMeetingCode } from "./utils/meetingCode";
import { getMeetingErrorMessage } from "./utils/meetingError";

function MeetPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [liveMeetings, setLiveMeetings] = useState<IMeeting[]>([]);
  const [upcomingMeetings, setUpcomingMeetings] = useState<IMeeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [codeError, setCodeError] = useState("");
  const [linkCode, setLinkCode] = useState<string | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [editing, setEditing] = useState<IMeeting | null>(null);

  const joinCode = normalizeMeetingCode(codeInput);

  const loadMeetings = useCallback(async () => {
    try {
      const [live, upcoming] = await Promise.all([
        findMeetings({ scope: "LIVE" }),
        findMeetings({ scope: "UPCOMING", size: 10 }),
      ]);
      setLiveMeetings(live.items);
      setUpcomingMeetings(upcoming.items);
    } catch {
      toast.error("Không tải được danh sách cuộc họp");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMeetings();
  }, [loadMeetings]);

  useMeetingEvent(["MEETING_STARTED", "MEETING_INVITED"], loadMeetings);

  const createNow = async (onCreated: (meeting: IMeeting) => void) => {
    setCreating(true);
    try {
      onCreated(await createMeeting({}));
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không tạo được cuộc họp"));
    } finally {
      setCreating(false);
    }
  };

  const openSchedule = (meeting: IMeeting | null) => {
    setEditing(meeting);
    setScheduleOpen(true);
  };

  const handleJoin = () => {
    if (joinCode) {
      navigate(`/meet/${joinCode}`);
    } else if (codeInput.trim()) {
      setCodeError(
        "Mã không đúng. Mã cuộc họp gồm 10 chữ cái, ví dụ abc-defg-hij.",
      );
    }
  };

  const handleDelete = async (meeting: IMeeting) => {
    try {
      await deleteMeeting(meeting.code);
      toast.success("Đã xoá cuộc họp");
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không xoá được cuộc họp"));
    }
    await loadMeetings();
  };

  const renderList = (title: string, meetings: IMeeting[]) => (
    <section>
      <h2 className="mb-3 text-base font-medium text-[#202124]">{title}</h2>
      {meetings.length ? (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {meetings.map((meeting) => (
            <MeetingListItem
              key={meeting.id}
              meeting={meeting}
              isHost={meeting.hostId === currentUser?.id}
              onJoin={() => navigate(`/meet/${meeting.code}`)}
              onEdit={() => openSchedule(meeting)}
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
    </section>
  );

  return (
    <ConfigProvider theme={{ token: { colorPrimary: "#1a73e8" } }}>
      <div className="mx-auto grid max-w-6xl gap-12 py-8 lg:grid-cols-2 lg:py-14">
        <div>
          <h1 className="m-0 text-3xl leading-tight font-normal text-[#202124] sm:text-[44px]">
            Họp video cho lớp học và nhóm của bạn
          </h1>
          <p className="mt-4 mb-8 text-lg text-[#5f6368]">
            Kết nối, cộng tác và học tập ở mọi nơi với EduMeet
          </p>

          <div className="flex flex-wrap items-start gap-3">
            <Dropdown
              trigger={["click"]}
              menu={{
                items: [
                  {
                    key: "later",
                    icon: <LinkOutlined />,
                    label: "Tạo cuộc họp để dùng sau",
                    onClick: () => createNow(({ code }) => setLinkCode(code)),
                  },
                  {
                    key: "instant",
                    icon: <PlusOutlined />,
                    label: "Bắt đầu cuộc họp tức thì",
                    onClick: () =>
                      createNow(({ code }) =>
                        navigate(`/meet/${code}?instant=1`),
                      ),
                  },
                  {
                    key: "schedule",
                    icon: <CalendarOutlined />,
                    label: "Lên lịch cuộc họp",
                    onClick: () => openSchedule(null),
                  },
                ],
              }}
            >
              <Button
                type="primary"
                size="large"
                icon={<VideoCameraOutlined />}
                loading={creating}
              >
                Cuộc họp mới
              </Button>
            </Dropdown>

            <div className="min-w-60 flex-1">
              <div className="flex gap-2">
                <Input
                  size="large"
                  prefix={<Keyboard size={18} color="#5f6368" />}
                  placeholder="Nhập mã hoặc đường liên kết"
                  aria-label="Nhập mã hoặc đường liên kết"
                  value={codeInput}
                  status={codeError ? "error" : undefined}
                  onChange={(event) => {
                    setCodeInput(event.target.value);
                    setCodeError("");
                  }}
                  onPressEnter={handleJoin}
                />
                <Button
                  type="text"
                  size="large"
                  disabled={!joinCode}
                  onClick={handleJoin}
                >
                  Tham gia
                </Button>
              </div>
              {codeError && (
                <p role="alert" className="mt-1 mb-0 text-sm text-[#d93025]">
                  {codeError}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-8">
          {loading ? (
            <Spin className="mt-16" />
          ) : (
            <>
              {renderList("Đang diễn ra", liveMeetings)}
              {renderList("Sắp tới", upcomingMeetings)}
            </>
          )}
        </div>
      </div>

      <MeetingLinkModal code={linkCode} onClose={() => setLinkCode(null)} />
      <ScheduleMeetingModal
        open={scheduleOpen}
        meeting={editing}
        onClose={() => setScheduleOpen(false)}
        onSaved={loadMeetings}
      />
    </ConfigProvider>
  );
}

export default MeetPage;
