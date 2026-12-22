import { Button, Select, Spin } from "antd";
import { useEffect, useRef, useState } from "react";

import type { ICallee } from "@/interfaces/meeting.interface";
import { searchUsers } from "@/services/userApi";

import UserAvatar from "./UserAvatar";

const DEBOUNCE_MS = 300;
const MIN_LENGTH = 2;

export type SelectedUser = ICallee;

interface UserSelectProps {
  id?: string;
  value?: SelectedUser[];
  onChange?: (users: SelectedUser[]) => void;
  placeholder?: string;
  /** Adds a button to call a person right away. */
  onCall?: (user: SelectedUser) => void;
}

/** Picks several people by searching them. Works as an antd form field. */
function UserSelect({
  id,
  value = [],
  onChange,
  placeholder = "Nhập tên hoặc email",
  onCall,
}: UserSelectProps) {
  const [found, setFound] = useState<SelectedUser[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const timer = useRef<number>(undefined);
  const latestQuery = useRef("");

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleSearch = (text: string) => {
    const q = text.trim();
    latestQuery.current = q;
    setQuery(q);
    window.clearTimeout(timer.current);

    if (q.length < MIN_LENGTH) {
      setFound([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    timer.current = window.setTimeout(async () => {
      const users = await searchUsers(q).catch(() => []);
      // A slow answer to an older query must not replace the newer one
      if (latestQuery.current !== q) return;
      setFound(users);
      setLoading(false);
    }, DEBOUNCE_MS);
  };

  const handleChange = (picked: { value: number }[]) => {
    const known = [...value, ...found];
    onChange?.(
      picked.flatMap(
        (item) => known.find((user) => user.id === item.value) ?? [],
      ),
    );
    handleSearch("");
  };

  // Picked people are left out, otherwise Tab would unselect the last one
  const options = found
    .filter((user) => !value.some((picked) => picked.id === user.id))
    .map((user) => ({ value: user.id, label: user.fullName, user }));

  return (
    <Select
      id={id}
      mode="multiple"
      className="w-full"
      labelInValue
      value={value.map((user) => ({
        value: user.id,
        label: (
          <span className="flex h-full items-center gap-1.5">
            <UserAvatar
              userId={user.id}
              name={user.fullName}
              avatar={user.avatar}
              size={18}
            />
            {user.fullName}
          </span>
        ),
      }))}
      options={options}
      onChange={handleChange}
      showSearch={{ filterOption: false, onSearch: handleSearch }}
      placeholder={placeholder}
      notFoundContent={
        loading ? (
          <Spin size="small" />
        ) : query.length < MIN_LENGTH ? (
          "Nhập ít nhất 2 ký tự để tìm"
        ) : (
          "Không tìm thấy ai"
        )
      }
      optionRender={({ data }) => (
        <span className="flex items-center gap-2">
          <UserAvatar
            userId={data.user.id}
            name={data.user.fullName}
            avatar={data.user.avatar}
            size={24}
          />
          <span className="min-w-0 flex-1 truncate">{data.user.fullName}</span>
          {onCall && (
            <Button
              size="small"
              aria-label={`Gọi ${data.user.fullName}`}
              onClick={(event) => {
                // Not also picked for the invitation
                event.stopPropagation();
                onCall(data.user);
              }}
            >
              Gọi
            </Button>
          )}
        </span>
      )}
    />
  );
}

export default UserSelect;
