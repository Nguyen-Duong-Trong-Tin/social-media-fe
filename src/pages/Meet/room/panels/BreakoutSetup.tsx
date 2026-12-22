import { useParticipants } from "@livekit/components-react";
import { Button, Dropdown, Input, InputNumber, Select } from "antd";
import { Shuffle } from "lucide-react";
import { useState } from "react";
import type { DragEvent, ReactNode } from "react";
import { toast } from "react-toastify";

import { shuffleBreakouts } from "@/services/meetingApi";

import UserAvatar from "../../components/UserAvatar";
import {
  getMeetingErrorCode,
  getMeetingErrorMessage,
} from "../../utils/meetingError";
import { hasHostRights, parseParticipantMeta } from "../../utils/roomMetadata";
import type { ParticipantMeta } from "../../utils/roomMetadata";
import { useBreakouts } from "../contexts/BreakoutContext";
import { useMeetingUi } from "../MeetingUiContext";

const MAX_ROOMS = 20;
const DURATIONS = [
  { value: 0, label: "Không giới hạn" },
  ...[5, 10, 15, 30].map((value) => ({ value, label: `${value} phút` })),
];

interface Draft {
  name: string;
  userIds: number[];
}

const getDefaultName = (index: number) => `Phòng ${index + 1}`;

const resize = (rooms: Draft[], count: number): Draft[] =>
  Array.from(
    { length: count },
    (_, index) => rooms[index] ?? { name: getDefaultName(index), userIds: [] },
  );

/** Splits the people in the main room over new breakout rooms. */
function BreakoutSetup() {
  const { code } = useMeetingUi();
  const { open, reload } = useBreakouts();
  const [rooms, setRooms] = useState(() => resize([], 2));
  const [duration, setDuration] = useState(0);
  const [isShuffling, setIsShuffling] = useState(false);
  const [isOpening, setIsOpening] = useState(false);

  // Hosts are not assigned: they may enter every room
  const people = useParticipants()
    .map(({ metadata, name }) => parseParticipantMeta(metadata, name))
    .filter(
      ({ userId, guest, role }) => userId && !guest && !hasHostRights(role),
    );
  const findRoom = (userId: number) =>
    rooms.findIndex(({ userIds }) => userIds.includes(userId));
  const unassigned = people.filter(({ userId }) => findRoom(userId) < 0);

  /** -1 takes the person out of the rooms. */
  const move = (userId: number, target: number) =>
    setRooms((old) =>
      old.map((room, index) => {
        const others = room.userIds.filter((id) => id !== userId);
        return {
          ...room,
          userIds: index === target ? [...others, userId] : others,
        };
      }),
    );

  const handleShuffle = async () => {
    setIsShuffling(true);
    try {
      const suggested = await shuffleBreakouts(code, rooms.length);
      setRooms((old) =>
        suggested.map(({ name, members }, index) => ({
          name: old[index]?.name ?? name,
          userIds: members.map(({ userId }) => userId),
        })),
      );
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không xáo được"));
    } finally {
      setIsShuffling(false);
    }
  };

  const handleOpen = async () => {
    setIsOpening(true);
    try {
      const present = new Set(people.map(({ userId }) => userId));
      await open(
        rooms.map(({ name, userIds }, index) => ({
          name: name.trim() || getDefaultName(index),
          userIds: userIds.filter((userId) => present.has(userId)),
        })),
        duration || null,
      );
    } catch (error) {
      toast.error(getMeetingErrorMessage(error, "Không mở được các phòng"));
      if (getMeetingErrorCode(error) === "BREAKOUTS_ALREADY_OPEN") reload();
      setIsOpening(false);
    }
  };

  const renderPerson = (person: ParticipantMeta) => (
    <Person
      key={person.userId}
      person={person}
      targets={[
        ...rooms.map(({ name }, index) => ({
          key: String(index),
          label: name.trim() || getDefaultName(index),
        })),
        { key: "-1", label: "Chưa xếp phòng" },
      ].filter(({ key }) => Number(key) !== findRoom(person.userId))}
      onMove={(target) => move(person.userId, target)}
    />
  );

  return (
    <div className="flex flex-col gap-3 px-5 pb-5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="breakout-count" className="text-sm">
          Số phòng
        </label>
        <InputNumber
          id="breakout-count"
          min={1}
          max={MAX_ROOMS}
          precision={0}
          value={rooms.length}
          onChange={(count) => count && setRooms((old) => resize(old, count))}
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="breakout-duration" className="text-sm">
          Thời lượng
        </label>
        <Select
          id="breakout-duration"
          className="w-40"
          options={DURATIONS}
          value={duration}
          onChange={setDuration}
        />
      </div>
      <Button
        icon={<Shuffle size={16} />}
        loading={isShuffling}
        disabled={!people.length}
        onClick={handleShuffle}
      >
        Xáo ngẫu nhiên
      </Button>

      <DropZone
        label="Chưa xếp phòng"
        onDrop={(userId) => move(userId, -1)}
        header={
          <span className="text-sm">Chưa xếp phòng ({unassigned.length})</span>
        }
      >
        {unassigned.map(renderPerson)}
      </DropZone>
      {rooms.map((room, index) => (
        <DropZone
          key={index}
          label={getDefaultName(index)}
          onDrop={(userId) => move(userId, index)}
          header={
            <Input
              variant="borderless"
              aria-label={`Tên phòng ${index + 1}`}
              maxLength={100}
              value={room.name}
              onChange={({ target }) =>
                setRooms((old) =>
                  old.map((other, i) =>
                    i === index ? { ...other, name: target.value } : other,
                  ),
                )
              }
            />
          }
        >
          {people
            .filter(({ userId }) => room.userIds.includes(userId))
            .map(renderPerson)}
        </DropZone>
      ))}

      <Button
        type="primary"
        loading={isOpening}
        disabled={unassigned.length === people.length}
        onClick={handleOpen}
      >
        Mở phòng
      </Button>
    </div>
  );
}

interface DropZoneProps {
  label: string;
  header: ReactNode;
  onDrop: (userId: number) => void;
  children: ReactNode[];
}

function DropZone({ label, header, onDrop, children }: DropZoneProps) {
  const [isOver, setIsOver] = useState(false);

  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    setIsOver(false);
    const userId = Number(event.dataTransfer.getData("text/plain"));
    if (userId) onDrop(userId);
  };

  return (
    <section
      aria-label={label}
      onDragOver={(event) => {
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={handleDrop}
      className={`rounded-xl bg-[#3c4043] p-3 outline-[#8ab4f8] ${isOver ? "outline-2" : ""}`}
    >
      {header}
      <div className="mt-2 flex min-h-8 flex-wrap gap-1.5">
        {children.length ? (
          children
        ) : (
          <span className="text-xs text-[#9aa0a6]">Kéo người vào đây</span>
        )}
      </div>
    </section>
  );
}

interface PersonProps {
  person: ParticipantMeta;
  targets: { key: string; label: string }[];
  onMove: (target: number) => void;
}

/** Dragged to a room, or moved with a menu where dragging does not work. */
function Person({ person, targets, onMove }: PersonProps) {
  const { userId, fullName, avatar } = person;

  return (
    <Dropdown
      trigger={["click"]}
      menu={{ items: targets, onClick: ({ key }) => onMove(Number(key)) }}
    >
      <button
        type="button"
        draggable
        onDragStart={({ dataTransfer }) =>
          dataTransfer.setData("text/plain", String(userId))
        }
        className="flex max-w-full cursor-grab items-center gap-1.5 rounded-full bg-[#5f6368] py-1 pr-3 pl-1 text-xs"
      >
        <UserAvatar userId={userId} name={fullName} avatar={avatar} size={22} />
        <span className="truncate">{fullName}</span>
      </button>
    </Dropdown>
  );
}

export default BreakoutSetup;
