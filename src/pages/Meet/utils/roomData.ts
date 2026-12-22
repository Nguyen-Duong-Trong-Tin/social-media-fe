const encoder = new TextEncoder();
const decoder = new TextDecoder();

export const encodeData = (data: unknown) =>
  encoder.encode(JSON.stringify(data));

/** Null when the payload is not JSON: other people's clients can send anything. */
export const decodeData = <T>(payload: Uint8Array): T | null => {
  try {
    return JSON.parse(decoder.decode(payload)) as T;
  } catch {
    return null;
  }
};
