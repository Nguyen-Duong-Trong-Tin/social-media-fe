import { VideoCameraOutlined } from "@ant-design/icons";
import { Button } from "antd";
import { useState } from "react";

import { useStartCall } from "@/hooks/useStartCall";

import UserSelect from "./UserSelect";
import type { SelectedUser } from "./UserSelect";

/** Calls people directly, without a meeting to share first. */
function CallCard() {
  const [users, setUsers] = useState<SelectedUser[]>([]);
  const { startCall, isStarting } = useStartCall();

  return (
    <section
      aria-label="Gọi"
      className="mt-8 rounded-xl border border-[#dadce0] p-5"
    >
      <h2 className="mt-0 mb-3 text-base font-medium text-[#202124]">Gọi</h2>
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-60 flex-1">
          <UserSelect
            id="call-users"
            value={users}
            onChange={setUsers}
            placeholder="Nhập tên hoặc email người cần gọi"
          />
        </div>
        <Button
          type="primary"
          icon={<VideoCameraOutlined />}
          disabled={!users.length}
          loading={isStarting}
          onClick={() => startCall(users)}
        >
          Gọi video
        </Button>
      </div>
    </section>
  );
}

export default CallCard;
