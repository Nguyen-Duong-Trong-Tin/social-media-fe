import { Badge, Tooltip } from "antd";
import type { ReactNode } from "react";

interface ControlButtonProps {
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  /** Switched on, e.g. an open panel. */
  active?: boolean;
  /** Microphone or camera turned off. */
  off?: boolean;
  disabled?: boolean;
  /** Without the round background, for the panel buttons. */
  plain?: boolean;
  badge?: number;
}

const getColors = ({ active, off, plain }: ControlButtonProps) => {
  if (off) return "bg-[#ea4335] text-white hover:bg-[#d93025]";
  if (active && !plain) return "bg-[#8ab4f8] text-[#202124]";
  if (active) return "text-[#8ab4f8] hover:bg-white/10";
  return plain
    ? "text-[#e8eaed] hover:bg-white/10"
    : "bg-[#3c4043] text-[#e8eaed] hover:bg-[#4a4e52]";
};

function ControlButton(props: ControlButtonProps) {
  const { label, icon, onClick, active, disabled, badge } = props;

  return (
    <Tooltip title={label}>
      <Badge count={badge} size="small" color="#1a73e8" offset={[-6, 6]}>
        <button
          type="button"
          aria-label={label}
          aria-pressed={active}
          disabled={disabled}
          onClick={onClick}
          className={`flex size-11 items-center justify-center rounded-full transition-colors [&_svg]:size-5 ${getColors(props)} ${
            disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
          }`}
        >
          {icon}
        </button>
      </Badge>
    </Tooltip>
  );
}

export default ControlButton;
