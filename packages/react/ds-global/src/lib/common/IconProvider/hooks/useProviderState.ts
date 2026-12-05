import { useState } from "react";
import createIconRegistry from "../createIconRegistry.js";
import type { UseProviderStateProps, UseProviderStateResult } from "./types.js";

/** Holds the registry an `IconProvider` shares with its icons, for its lifetime. */
export default function useProviderState(
  ..._: UseProviderStateProps
): UseProviderStateResult {
  const [registry] = useState(createIconRegistry);
  return registry;
}
