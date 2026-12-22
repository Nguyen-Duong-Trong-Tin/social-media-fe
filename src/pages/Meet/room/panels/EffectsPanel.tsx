import EffectPicker from "../../components/EffectPicker";
import { useEffects } from "../contexts/EffectsContext";
import { useMeetingUi } from "../MeetingUiContext";

function EffectsPanel() {
  const { choices } = useMeetingUi();
  const { track, isApplying } = useEffects();

  return (
    <div className="px-5 pb-5">
      <EffectPicker track={track} isApplying={isApplying} choices={choices} />
    </div>
  );
}

export default EffectsPanel;
