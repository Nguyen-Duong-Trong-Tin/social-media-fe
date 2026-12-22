import { SearchOutlined, UserAddOutlined } from "@ant-design/icons";
import { useParticipants } from "@livekit/components-react";
import { Button, Dropdown, Input, Modal } from "antd";
import type { MenuProps } from "antd";
import { Track } from "livekit-client";
import type { Participant } from "livekit-client";
import { EllipsisVertical, MicOff } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

import type { MeetingTrackSource } from "@/interfaces/meeting.interface";
import {
  addCoHost,
  lowerAllHands,
  lowerHand,
  muteAll,
  muteGuest,
  muteParticipant,
  removeCoHost,
  removeGuest,
  removeParticipant,
} from "@/services/meetingApi";

import UserAvatar from "../../components/UserAvatar";
import { getMeetingErrorMessage } from "../../utils/meetingError";
import { getGuestId } from "../../utils/roomMetadata";
import { useJoinRequests } from "../contexts/JoinRequestsContext";
import { useRaisedHands } from "../contexts/RaisedHandsContext";
import { useMyMeetingRole } from "../hooks/useMyMeetingRole";
import { useParticipantMeta } from "../hooks/useParticipantMeta";
import {
  useIsMicOn,
  useIsPresenting,
  useIsTalking,
} from "../hooks/useParticipantState";
import GuestTag from "../GuestTag";
import { useMeetingUi } from "../MeetingUiContext";
import SoundWave from "../SoundWave";

const runAction = async (action: () => Promise<unknown>, done?: string) => {
  try {
    await action();
    if (done) toast.success(done);
  } catch (error) {
    toast.error(getMeetingErrorMessage(error, "Không thực hiện được"));
  }
};

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase();

function PeoplePanel() {
  const { code, setDialog } = useMeetingUi();
  const { canModerate } = useMyMeetingRole();
  const participants = useParticipants();
  const raisedHands = useRaisedHands();
  const [keyword, setKeyword] = useState("");

  const rankOf = ({ identity }: Participant) => {
    const rank = raisedHands.indexOf(identity);
    return rank < 0 ? Infinity : rank;
  };
  const nameOf = ({ name, identity }: Participant) => name || identity;

  const people = participants
    .filter((person) => normalize(nameOf(person)).includes(normalize(keyword)))
    .sort((a, b) => {
      const [rankA, rankB] = [rankOf(a), rankOf(b)];
      if (rankA !== rankB) return rankA - rankB;
      if (a.isLocal !== b.isLocal) return a.isLocal ? -1 : 1;
      return nameOf(a).localeCompare(nameOf(b), "vi");
    });

  return (
    <div className="flex flex-col gap-4 px-4 pb-5">
      <Button
        type="primary"
        shape="round"
        className="self-start"
        icon={<UserAddOutlined />}
        onClick={() => setDialog("invite")}
      >
        Thêm người
      </Button>
      <Input
        allowClear
        prefix={<SearchOutlined />}
        placeholder="Tìm người"
        aria-label="Tìm người"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
      />

      <WaitingList />

      <section>
        <h3 className="m-0 text-sm font-medium text-[#9aa0a6]">
          Trong cuộc họp ({participants.length})
        </h3>
        {canModerate && (
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              size="small"
              shape="round"
              onClick={() =>
                runAction(() => muteAll(code), "Đã tắt tiếng mọi người")
              }
            >
              Tắt tiếng tất cả
            </Button>
            {raisedHands.length > 0 && (
              <Button
                size="small"
                shape="round"
                onClick={() => runAction(() => lowerAllHands(code))}
              >
                Hạ tay tất cả
              </Button>
            )}
          </div>
        )}
        <ul className="m-0 mt-2 list-none p-0">
          {people.map((person) => (
            <PersonRow key={person.identity} participant={person} />
          ))}
        </ul>
      </section>
    </div>
  );
}

function WaitingList() {
  const { requests, approve, deny, approveAll } = useJoinRequests();
  if (!requests.length) return null;

  return (
    <section aria-label="Đang chờ" className="rounded-xl bg-[#3c4043] p-3">
      <div className="flex items-center justify-between">
        <h3 className="m-0 text-sm font-medium">
          Đang chờ ({requests.length})
        </h3>
        {requests.length > 1 && (
          <Button type="link" size="small" onClick={approveAll}>
            Cho phép tất cả
          </Button>
        )}
      </div>
      <ul className="m-0 mt-2 flex list-none flex-col gap-3 p-0">
        {requests.map((person) => {
          const { userId, guestRequestId, fullName, avatar } = person;
          return (
            <li
              key={`${userId}/${guestRequestId}`}
              className="flex items-center gap-2"
            >
              <UserAvatar
                userId={userId ?? 0}
                name={fullName}
                avatar={avatar}
              />
              <span className="flex min-w-0 flex-1 items-center gap-1.5 text-sm">
                <span className="truncate">{fullName}</span>
                {guestRequestId !== null && <GuestTag />}
              </span>
              <Button size="small" onClick={() => deny(person)}>
                Từ chối
              </Button>
              <Button
                size="small"
                type="primary"
                onClick={() => approve(person)}
              >
                Cho phép
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PersonRow({ participant }: { participant: Participant }) {
  const { code, pinnedId, togglePin } = useMeetingUi();
  const { isHost, canModerate } = useMyMeetingRole();
  const meta = useParticipantMeta(participant);
  const micOn = useIsMicOn(participant);
  const talking = useIsTalking(participant) && micOn;
  const presenting = useIsPresenting(participant);
  const handRank = useRaisedHands().indexOf(participant.identity) + 1;
  const [modal, modalHolder] = Modal.useModal();

  const { userId, fullName, role, guest } = meta;
  const { isLocal } = participant;
  const tileId = `${participant.identity}:${Track.Source.Camera}`;
  const isPinned = pinnedId === tileId;
  const roleLabel =
    role === "HOST"
      ? "Người tổ chức"
      : role === "CO_HOST"
        ? "Người đồng tổ chức"
        : "";

  const confirmRemove = () =>
    modal.confirm({
      title: `Xoá ${fullName} khỏi cuộc họp?`,
      content: "Người này phải gửi yêu cầu nếu muốn tham gia lại.",
      okText: "Xoá",
      okButtonProps: { danger: true },
      cancelText: "Huỷ",
      onOk: () =>
        runAction(() =>
          guest
            ? removeGuest(code, getGuestId(participant.identity))
            : removeParticipant(code, userId),
        ),
    });

  const mute = (source: MeetingTrackSource) =>
    runAction(() =>
      guest
        ? muteGuest(code, getGuestId(participant.identity), source)
        : muteParticipant(code, userId, source),
    );

  // Same rules as the backend: co-hosts have no power over the host and each other's place
  const canControl = !isLocal && (isHost || role !== "HOST");
  const canRemove = !isLocal && (isHost || role === "PARTICIPANT");

  const items: MenuProps["items"] = [
    {
      key: "pin",
      label: isPinned ? "Bỏ ghim" : "Ghim",
      onClick: () => togglePin(tileId),
    },
  ];
  if (canControl && micOn) {
    items.push({
      key: "mute",
      label: "Tắt tiếng",
      onClick: () => mute("MICROPHONE"),
    });
  }
  if (canControl && presenting) {
    items.push({
      key: "stop-presenting",
      label: "Dừng trình bày",
      onClick: () => mute("SCREEN_SHARE"),
    });
  }
  if (isHost && !isLocal && !guest) {
    items.push(
      role === "CO_HOST"
        ? {
            key: "co-host",
            label: "Bỏ quyền đồng tổ chức",
            onClick: () => runAction(() => removeCoHost(code, userId)),
          }
        : {
            key: "co-host",
            label: "Đặt làm người đồng tổ chức",
            onClick: () => runAction(() => addCoHost(code, userId)),
          },
    );
  }
  if (handRank > 0 && (isLocal || canControl)) {
    items.push({
      key: "lower-hand",
      label: "Hạ tay",
      onClick: () => runAction(() => lowerHand(code, userId)),
    });
  }
  if (canRemove) {
    items.push({
      key: "remove",
      danger: true,
      label: "Xoá khỏi cuộc họp",
      onClick: confirmRemove,
    });
  }

  return (
    <li className="flex items-center gap-3 py-2">
      {modalHolder}
      <UserAvatar userId={userId} name={fullName} avatar={meta.avatar} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-sm">
          <span className="truncate">
            {fullName}
            {isLocal && " (Bạn)"}
          </span>
          {guest && <GuestTag />}
        </div>
        {roleLabel && <div className="text-xs text-[#9aa0a6]">{roleLabel}</div>}
      </div>
      {handRank > 0 && (
        <span
          aria-label={`Giơ tay thứ ${handRank}`}
          className="shrink-0 rounded-full bg-[#e8eaed] px-2 py-0.5 text-sm text-[#202124]"
        >
          ✋ {handRank}
        </span>
      )}
      <span className="flex size-6 shrink-0 items-center justify-center">
        {micOn ? (
          <SoundWave active={talking} />
        ) : (
          <MicOff size={16} aria-label="Micrô đang tắt" />
        )}
      </span>
      {canModerate && (
        <Dropdown trigger={["click"]} placement="bottomRight" menu={{ items }}>
          <button
            type="button"
            aria-label={`Tuỳ chọn cho ${fullName}`}
            className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-white/10"
          >
            <EllipsisVertical size={18} />
          </button>
        </Dropdown>
      )}
    </li>
  );
}

export default PeoplePanel;
