import type { ReactNode } from "react";

export type OverviewBoundaryProps = {
  /** What stands in when the canvas cannot be drawn. */
  readonly fallback: ReactNode;
  /** The canvas. */
  readonly children: ReactNode;
};

export type OverviewBoundaryState = {
  readonly failed: boolean;
};
