/// <reference types="vite/client" />
/// <reference path="./types/emoji-picker.d.ts" />


interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_WS_URL: string;
  /** "true" connects to the old Node backend over socket.io */
  readonly VITE_LEGACY_SOCKET?: string;
}
