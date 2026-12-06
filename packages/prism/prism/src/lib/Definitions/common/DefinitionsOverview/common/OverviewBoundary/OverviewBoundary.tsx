import { Component, type ReactNode } from "react";
import type { OverviewBoundaryProps, OverviewBoundaryState } from "./types.js";

/**
 * Draws the fallback in place of a canvas that could not be drawn, as when
 * the browser cannot load React Flow's chunk. It renders no element of its
 * own.
 */
export default class OverviewBoundary extends Component<
  OverviewBoundaryProps,
  OverviewBoundaryState
> {
  override state: OverviewBoundaryState = { failed: false };

  static getDerivedStateFromError(): OverviewBoundaryState {
    return { failed: true };
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
