/** A drawing's natural viewport, in CSS pixels. */
export interface FrameProps {
  /** Width at which the work was drawn. Supply both dimensions for a fixed viewport. */
  width?: number;
  /** Height of the complete work, including any controls inside its viewport. */
  height?: number;
  /** Optional full-size destination. */
  href?: string;
}
