import type { ReactNode } from "react";

interface MessageScreenProps {
  title: string;
  description?: ReactNode;
  /** Buttons. */
  children?: ReactNode;
}

/** Full screen message, e.g. for a wrong link or a finished meeting. */
function MessageScreen({ title, description, children }: MessageScreenProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-white px-6 text-center text-[#202124]">
      <h1 className="m-0 text-3xl font-normal">{title}</h1>
      {description && <div className="text-[#5f6368]">{description}</div>}
      <div className="flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}

export default MessageScreen;
