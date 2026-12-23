import { useContext } from "react";
import Context from "../Context.js";
import type { UseRovingStopResult } from "./types.js";

/**
 * Reads the nearest composite's roving stop, for a component that holds
 * controls: whether it roves at all, and which control holds the stop.
 *
 * @returns The id of the control, or `undefined` outside a roving context.
 */
export default function useRovingStop(): UseRovingStopResult {
  return useContext(Context);
}
