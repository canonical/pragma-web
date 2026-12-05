import type { LimitExceeded } from "./types.js";

/** Tell whether a thrown value reports a text going past a limit. */
export default function isLimitExceeded(
  value: unknown,
): value is LimitExceeded {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { limitExceeded?: unknown }).limitExceeded === true
  );
}
