import { Button, Empty, Spin } from "antd";
import type { ReactNode } from "react";

interface ListSectionProps {
  title: string;
  /** Next to the title. */
  extra?: ReactNode;
  isEmpty: boolean;
  emptyText: string;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  hasMore?: boolean;
  onLoadMore?: () => void;
  children: ReactNode;
}

/** A titled list with its loading, empty and failed states. */
function ListSection({
  title,
  extra,
  isEmpty,
  emptyText,
  loading,
  failed,
  onRetry,
  hasMore = false,
  onLoadMore,
  children,
}: ListSectionProps) {
  return (
    <section aria-label={title} className="mb-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-xl font-bold">{title}</h2>
        {extra}
      </div>

      {children}

      {loading && <Spin className="w-full py-6" />}
      {!loading && failed && (
        <div className="py-6 text-center text-gray-500">
          Không tải được danh sách.{" "}
          <Button type="link" onClick={onRetry}>
            Thử lại
          </Button>
        </div>
      )}
      {!loading && !failed && isEmpty && (
        <Empty className="py-6" description={emptyText} />
      )}
      {!loading && !failed && hasMore && onLoadMore && (
        <div className="mt-4 text-center">
          <Button onClick={onLoadMore}>Xem thêm</Button>
        </div>
      )}
    </section>
  );
}

export default ListSection;
