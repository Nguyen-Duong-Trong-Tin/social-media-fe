import { Modal } from "antd";

import { MOD_KEY } from "../hooks/useShortcuts";
import { useMeetingUi } from "../MeetingUiContext";

const SHORTCUTS = [
  { keys: `${MOD_KEY} + D`, description: "Bật hoặc tắt micrô" },
  { keys: `${MOD_KEY} + E`, description: "Bật hoặc tắt máy ảnh" },
  { keys: `${MOD_KEY} + Alt + H`, description: "Giơ tay hoặc hạ tay" },
];

function ShortcutsDialog() {
  const { dialog, setDialog } = useMeetingUi();

  return (
    <Modal
      open={dialog === "shortcuts"}
      onCancel={() => setDialog(null)}
      footer={null}
      width={440}
      title="Phím tắt"
    >
      <ul className="m-0 flex list-none flex-col gap-3 p-0 pt-2">
        {SHORTCUTS.map(({ keys, description }) => (
          <li key={keys} className="flex items-center justify-between">
            {description}
            <kbd className="rounded bg-[#3c4043] px-2 py-1 font-sans text-sm">
              {keys}
            </kbd>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

export default ShortcutsDialog;
