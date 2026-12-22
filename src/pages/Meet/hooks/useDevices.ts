import { useEffect, useState } from "react";

const listDevices = async () => {
  const devices = await navigator.mediaDevices.enumerateDevices();
  // Without permission the browser hides the ids, and there is nothing to choose
  return devices.filter(({ deviceId }) => deviceId);
};

/**
 * Microphones, cameras and speakers. The names only appear once the user has
 * allowed a device, so the list is read again when `permissionKey` changes.
 */
export function useDevices(permissionKey?: unknown) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);

  useEffect(() => {
    // Missing when the page is not served over https
    if (!navigator.mediaDevices) return;

    let ignore = false;
    const load = () =>
      listDevices()
        .then((list) => {
          if (!ignore) setDevices(list);
        })
        .catch(() => undefined);

    load();
    navigator.mediaDevices.addEventListener("devicechange", load);
    return () => {
      ignore = true;
      navigator.mediaDevices.removeEventListener("devicechange", load);
    };
  }, [permissionKey]);

  const ofKind = (kind: MediaDeviceKind) =>
    devices.filter((device) => device.kind === kind);

  return {
    mics: ofKind("audioinput"),
    cameras: ofKind("videoinput"),
    speakers: ofKind("audiooutput"),
  };
}
