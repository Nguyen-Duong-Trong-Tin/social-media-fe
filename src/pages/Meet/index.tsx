import {
  CalendarOutlined,
  LinkOutlined,
  PlusOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";
import { Button, ConfigProvider, Dropdown, Input, Spin } from "antd";
import { Keyboard } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";

import { useMeetingEvent } from "@/hooks/useMeetingEvent";
import type { IMeeting } from "@/interfaces/meeting.interface";
import { createMeeting, findMeetings } from "@/services/meetingApi";

import CallCard from "./components/CallCard";
import MeetingLinkModal from "./components/MeetingLinkModal";
import MeetingList from "./components/MeetingList";
import MeetingNotesModal from "./components/MeetingNotesModal";
import MeetingRecordingsModal from "./components/MeetingRecordingsModal";
import ScheduleMeetingModal from "./components/ScheduleMeetingModal";
import { normalizeMeetingCode } from "./utils/meetingCode";
import { getMeetingErrorMessage } from "./utils/meetingError";

function MeetPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [liveMeetings, setLiveMeetings] = useState<IMeeting[]>([]);
  const [upcomingMeetings, setUpcomingMeetings] = useState<IMeeting[]>([]);
  const [pastMeetings, setPastMeetings] = useState<IMeeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [codeError, setCodeError] = useState("");
  const [linkCode, setLinkCode] = useState<string | null>(null);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const joinCode = normalizeMeetingCode(codeInput);

  const loadMeetings = useCallback(async () => {
    try {
      const [live, upcoming, past] = await Promise.all([
        findMeetings({ scope: "LIVE" }),
        findMeetings({ scope: "UPCOMING", size: 10 }),
        findMeetings({ scope: "PAST", size: 5 }),
      ]);
      setLiveMeetings(live.items);
      setUpcomingMeetings(upcoming.items);
      // A meeting held before can be live again or have a new date
      const listedIds = [...live.items, ...upcoming.items].map(({ id }) => id);
      setPastMeetings(past.items.filter(({ id }) => !listedIds.includes(id)));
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

  const handleJoin = () => {
    if (joinCode) {
      navigate(`/meet/${joinCode}`);
    } else if (codeInput.trim()) {
      setCodeError(
        "Mã không đúng. Mã cuộc họp gồm 10 chữ cái, ví dụ abc-defg-hij.",
      );
    }
  };

  const renderList = (title: string, meetings: IMeeting[]) => (
    <section>
      <h2 className="mb-3 text-base font-medium text-[#202124]">{title}</h2>
      <MeetingList meetings={meetings} onChanged={loadMeetings} />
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
                    onClick: () => setScheduleOpen(true),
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

          <CallCard />
        </div>

        <div className="flex flex-col gap-8">
          {loading ? (
            <Spin className="mt-16" />
          ) : (
            <>
              {renderList("Đang diễn ra", liveMeetings)}
              {renderList("Sắp tới", upcomingMeetings)}
              {pastMeetings.length > 0 && renderList("Đã họp", pastMeetings)}
            </>
          )}
        </div>
      </div>

      <MeetingLinkModal code={linkCode} onClose={() => setLinkCode(null)} />
      <ScheduleMeetingModal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        onSaved={loadMeetings}
      />
      <MeetingRecordingsModal
        code={normalizeMeetingCode(searchParams.get("recordings") ?? "")}
        onClose={() => setSearchParams({}, { replace: true })}
      />
      {/* Only hosts are told about notes, so only they come here */}
      <MeetingNotesModal
        code={normalizeMeetingCode(searchParams.get("notes") ?? "")}
        sessionId={Number(searchParams.get("session")) || undefined}
        canGenerate
        onClose={() => setSearchParams({}, { replace: true })}
      />
    </ConfigProvider>
  );
}

export default MeetPage;
