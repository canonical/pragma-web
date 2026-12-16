import { Component, type ReactNode } from "react";
import type { AnswerBoundaryProps, AnswerBoundaryState } from "./types.js";

/**
 * Draws the fallback in place of a query that failed. It never shows the
 * error: an upstream message may name what the reader should not see. Its
 * owner keys it by the query's variables, so other variables try again.
 * It renders no element of its own.
 */
export default class AnswerBoundary extends Component<
  AnswerBoundaryProps,
  AnswerBoundaryState
> {
  override state: AnswerBoundaryState = { failed: false };

  static getDerivedStateFromError(): AnswerBoundaryState {
    return { failed: true };
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
