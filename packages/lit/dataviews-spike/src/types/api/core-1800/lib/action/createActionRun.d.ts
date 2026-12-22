import type { ActionRunConfig, ActionRunRecord } from "./types.js";
/**
 * Create one action run: targets, payload and the selection revision are
 * captured at construction, so later selection changes can never retarget
 * execution. At least one target is required. Payload is captured by
 * reference; callers must not mutate it after construction.
 *
 * @note Impure by design: the record accumulates the outcomes a source
 * reports and rebuilds its snapshot; the run is the one place they settle.
 */
export default function createActionRun(config: ActionRunConfig): ActionRunRecord;
