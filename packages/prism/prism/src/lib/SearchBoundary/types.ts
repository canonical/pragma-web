import type { ReactNode } from "react";

export interface SearchBoundaryProps {
  /** What stands in for the results when the search fails. */
  readonly fallback: ReactNode;
  /** The results, read from the graph's `search` field. */
  readonly children: ReactNode;
  /** The words searched for: new words try again after a failure. */
  readonly text: string;
}

export interface SearchBoundaryState {
  /** The words whose search failed, if one did. */
  readonly failedText: string | undefined;
}
