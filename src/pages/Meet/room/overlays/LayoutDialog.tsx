import { Modal, Radio, Slider, Switch } from "antd";

import { MAX_TILES, MIN_TILES } from "../hooks/useLayoutPrefs";
import type { LayoutMode } from "../hooks/useLayoutPrefs";
import { useMeetingUi } from "../MeetingUiContext";

const MODES: { value: LayoutMode; label: string; description: string }[] = [
  {
    value: "AUTO",
    label: "Tự động",
    description: "Ưu tiên người trình bày và người đang nói",
  },
  { value: "TILED", label: "Xếp kề", description: "Mọi người có ô bằng nhau" },
  {
    value: "SPOTLIGHT",
    label: "Tiêu điểm",
    description: "Chỉ hiện người đang nói hoặc người được ghim",
  },
  {
    value: "SIDEBAR",
    label: "Thanh bên",
    description: "Một người hiện lớn, những người khác ở bên cạnh",
  },
];

function LayoutDialog() {
  const { dialog, setDialog, layout, updateLayout } = useMeetingUi();

  return (
    <Modal
      open={dialog === "layout"}
      onCancel={() => setDialog(null)}
      footer={null}
      width={440}
      title="Thay đổi bố cục"
    >
      <Radio.Group
        className="flex flex-col gap-3"
        value={layout.mode}
        onChange={(event) => updateLayout({ mode: event.target.value })}
      >
        {MODES.map(({ value, label, description }) => (
          <Radio key={value} value={value}>
            {label}
            <span className="block text-xs text-[#9aa0a6]">{description}</span>
          </Radio>
        ))}
      </Radio.Group>

      {layout.mode === "TILED" && (
        <div className="mt-5">
          <div>Số ô tối đa: {layout.maxTiles}</div>
          <Slider
            min={MIN_TILES}
            max={MAX_TILES}
            value={layout.maxTiles}
            onChange={(maxTiles) => updateLayout({ maxTiles })}
          />
        </div>
      )}

      <div className="mt-5 flex flex-col gap-3">
        <label className="flex items-center justify-between">
          Ẩn ô không có video
          <Switch
            checked={layout.hideWithoutVideo}
            onChange={(hideWithoutVideo) => updateLayout({ hideWithoutVideo })}
          />
        </label>
        <label className="flex items-center justify-between">
          Hiển thị chính mình
          <Switch
            checked={layout.showSelf}
            onChange={(showSelf) => updateLayout({ showSelf })}
          />
        </label>
      </div>
    </Modal>
  );
}

export default LayoutDialog;
