import { Component, type ReactNode } from "react";
import type { SearchBoundaryProps, SearchBoundaryState } from "./types.js";

/**
 * Keeps a failed search to the results it would have drawn: the search
 * field fails, the rest of the page stays. New words try again, without
 * remounting what is inside, so the last results stay on screen while the
 * next answer is on its way.
 */
export default class SearchBoundary extends Component<
  SearchBoundaryProps,
  SearchBoundaryState
> {
  override state: SearchBoundaryState = { failedText: undefined };

  static getDerivedStateFromError(): Partial<SearchBoundaryState> {
    return { failedText: "" };
  }

  override componentDidCatch(): void {
    this.setState({ failedText: this.props.text });
  }

  override render(): ReactNode {
    const { failedText } = this.state;
    const failed =
      failedText !== undefined &&
      (failedText === "" || failedText === this.props.text);

    return failed ? this.props.fallback : this.props.children;
  }
}
