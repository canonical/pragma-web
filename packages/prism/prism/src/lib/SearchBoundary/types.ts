import type { ReactNode } from "react";

export interface SearchBoundaryProps {
  /** What stands in for the results when the search fails. */
  readonly fallback: ReactNode;
  /**
   * The results, read from the graph's `search` field, given how many times
   * a failed search has been tried again: passed to Relay as `fetchKey`, it
   * makes Relay ask again rather than repeat the failure it remembers.
   */
  readonly children: (attempt: number) => ReactNode;
  /** The words searched for: new words try again after a failure. */
  readonly text: string;
}

export interface SearchBoundaryState {
  /**
   * The words whose search failed: `null` between the failure and the
   * moment they are recorded, `undefined` when nothing failed.
   */
  readonly failedText: string | null | undefined;
  /** How many times a failed search has been tried again. */
  readonly attempt: number;
}
