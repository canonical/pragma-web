import { onTestFinished } from "vitest";
import holdDeferredParts from "../src/testing/holdDeferredParts.js";
import type { DeferredPartsHold } from "../src/testing/types.js";

/**
 * Hold every part loaded after hydration until the test releases them, or
 * ends.
 *
 * @returns The hold.
 * @note Impure: gates the page's parts until the running test finishes.
 */
export default function holdPartsForTest(): DeferredPartsHold {
  const hold = holdDeferredParts();
  onTestFinished(() => hold.release());
  return hold;
}
