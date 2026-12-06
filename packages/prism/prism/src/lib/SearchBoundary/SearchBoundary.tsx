import { Component, type ReactNode } from "react";
import type { SearchBoundaryProps, SearchBoundaryState } from "./types.js";

/**
 * Keeps a failed search to the results it would have drawn: the search
 * field fails, the rest of the page stays. Its children stay mounted while
 * nothing fails, so the last results stay on screen while the next answer
 * is on its way. A failure is remembered only for the words that failed:
 * any other words try again, and so do those words once the reader has
 * typed something else.
 */
export default class SearchBoundary extends Component<
  SearchBoundaryProps,
  SearchBoundaryState
> {
  override state: SearchBoundaryState = { failedText: undefined, attempt: 0 };

  static getDerivedStateFromError(): Partial<SearchBoundaryState> {
    // The words are not known here; componentDidCatch records them.
    return { failedText: null };
  }

  override componentDidCatch(): void {
    this.setState({ failedText: this.props.text });
  }

  override componentDidUpdate(previous: SearchBoundaryProps): void {
    const { failedText } = this.state;

    if (
      previous.text !== this.props.text &&
      typeof failedText === "string" &&
      failedText !== this.props.text
    ) {
      this.setState(({ attempt }) => ({
        failedText: undefined,
        attempt: attempt + 1,
      }));
    }
  }

  override render(): ReactNode {
    const { failedText } = this.state;
    const failed = failedText === null || failedText === this.props.text;

    return failed
      ? this.props.fallback
      : this.props.children(this.state.attempt);
  }
}
