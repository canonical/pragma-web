import type { ReactNode } from "react";

export type AnswerBoundaryProps = {
  /** What stands in when the children throw. */
  readonly fallback: ReactNode;
  /** What may throw. */
  readonly children: ReactNode;
};

export type AnswerBoundaryState = {
  readonly failed: boolean;
};
