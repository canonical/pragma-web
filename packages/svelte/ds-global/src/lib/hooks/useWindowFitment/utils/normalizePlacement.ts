import type { WindowFitmentPlacement, WindowFitmentSide } from "../types.js";

/** Coerce a bare logical side or a placement into a full logical placement. */
export default function normalizePlacement(
  entry: WindowFitmentSide | WindowFitmentPlacement,
): WindowFitmentPlacement {
  return typeof entry === "string" ? { side: entry, align: "center" } : entry;
}
