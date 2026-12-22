import { useMediaDeviceSelect } from "@livekit/components-react";
import { Dropdown } from "antd";
import { ChevronUp } from "lucide-react";

interface DeviceMenuButtonProps {
  label: string;
  kind: "audioinput" | "videoinput";
  onSelected: (deviceId: string) => void;
}

/** Small arrow next to the microphone and camera buttons. */
function DeviceMenuButton({ label, kind, onSelected }: DeviceMenuButtonProps) {
  const { devices, activeDeviceId, setActiveMediaDevice } =
    useMediaDeviceSelect({ kind });

  return (
    <Dropdown
      trigger={["click"]}
      placement="top"
      menu={{
        selectable: true,
        selectedKeys: [activeDeviceId],
        items: devices.length
          ? devices.map((device, index) => ({
              key: device.deviceId,
              label: device.label || `Thiết bị ${index + 1}`,
            }))
          : [{ key: "none", label: "Không có thiết bị nào", disabled: true }],
        onClick: ({ key }) => {
          setActiveMediaDevice(key);
          onSelected(key);
        },
      }}
    >
      <button
        type="button"
        aria-label={label}
        className="flex h-11 w-7 cursor-pointer items-center justify-center rounded-l-full bg-[#3c4043]/60 pr-1 text-[#e8eaed] hover:bg-[#4a4e52]"
      >
        <ChevronUp size={16} />
      </button>
    </Dropdown>
  );
}

export default DeviceMenuButton;
