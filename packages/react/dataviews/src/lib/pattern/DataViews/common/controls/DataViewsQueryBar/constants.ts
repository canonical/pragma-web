import type { Count } from "@canonical/dataviews-core";

/**
 * The container inline size below which the bar takes its narrow form,
 * in rem: the chips give way to a summary button that opens the sheet.
 * The stylesheet's container query holds the same width.
 */
export const NARROW_WIDTH_REM = 37.5;

/** What nobody has counted. */
export const UNCOUNTED: Count = Object.freeze({ kind: "unknown" });
