import { Component, type ReactNode } from "react";

/** Draws what a render threw in place of its children, so a test sees it. */
export default class Contained extends Component<
  { readonly children: ReactNode },
  { readonly thrown: string | null }
> {
  override state = { thrown: null };

  static getDerivedStateFromError(error: unknown) {
    return { thrown: String(error) };
  }

  override render(): ReactNode {
    return this.state.thrown ?? this.props.children;
  }
}
