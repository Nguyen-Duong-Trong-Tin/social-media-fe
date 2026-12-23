import {
  CloseOutlined,
  InfoCircleOutlined,
  WarningOutlined,
} from "@ant-design/icons";
import { useCallback, useEffect, useState } from "react";

import type { IAnnouncement } from "@/interfaces/announcement.interface";
import { getActiveAnnouncements } from "@/services/announcementApi";

const STORAGE_KEY = "dismissedAnnouncements";
const MAX_REMEMBERED = 50;
const REFRESH_MS = 5 * 60_000;

const readDismissed = (): number[] => {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "number") : [];
  } catch {
    return [];
  }
};

/** What the admins tell everybody, below the header. Each one stays closed on this device. */
function AnnouncementBar() {
  const [announcements, setAnnouncements] = useState<IAnnouncement[]>([]);
  const [dismissed, setDismissed] = useState(readDismissed);

  // What is shown stays when loading fails
  const load = useCallback(async () => {
    try {
      setAnnouncements(await getActiveAnnouncements());
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    load();
    const refresh = () => {
      if (document.visibilityState === "visible") load();
    };
    const interval = window.setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load]);

  const dismiss = (id: number) => {
    // Another tab may have closed others meanwhile
    const next = [...new Set([...readDismissed(), id])].slice(-MAX_REMEMBERED);
    setDismissed(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Without storage it only stays closed until the page is loaded again
    }
  };

  const shown = announcements.filter(({ id }) => !dismissed.includes(id));
  if (!shown.length) return null;

  return (
    <section aria-label="Thông báo từ quản trị viên">
      {shown.map(({ id, title, content, level }) => (
        <div
          key={id}
          className={`flex items-start gap-3 border-b px-7 py-2.5 text-sm ${
            level === "WARNING"
              ? "border-amber-200 bg-amber-100 text-amber-950"
              : "border-blue-100 bg-blue-50 text-blue-950"
          }`}
        >
          <span className="mt-0.5" aria-hidden="true">
            {level === "WARNING" ? <WarningOutlined /> : <InfoCircleOutlined />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="font-semibold wrap-anywhere">{title}</div>
            <div className="whitespace-pre-line wrap-anywhere">{content}</div>
          </div>
          <button
            type="button"
            aria-label={`Đóng thông báo ${title}`}
            className="cursor-pointer rounded p-1 opacity-70 hover:opacity-100"
            onClick={() => dismiss(id)}
          >
            <CloseOutlined />
          </button>
        </div>
      ))}
    </section>
  );
}

export default AnnouncementBar;
