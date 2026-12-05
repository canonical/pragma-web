import { useContext } from "react";
import Context from "../Context.js";
import type { UseIconRegistryProps, UseIconRegistryResult } from "./types.js";

/**
 * Returns the registry of the enclosing `IconProvider`, or `null` outside one,
 * where every icon stamps its own symbol.
 */
export default function useIconRegistry(
  ..._: UseIconRegistryProps
): UseIconRegistryResult {
  return useContext(Context);
}
