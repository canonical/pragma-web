import type { ReactElement } from "react";

/** A filled square: the simplest icon content. */
export const square = (
  <path d="M1 1h14v14H1z" fill="currentColor" />
) satisfies ReactElement;

/**
 * Renders a square with a square hole, cut by a mask: icon content that holds
 * an id of its own, prefixed with the symbol id.
 */
export const renderMasked = (id: string): ReactElement => (
  <>
    <defs>
      <mask id={`${id}-cutout`}>
        <rect width="16" height="16" fill="white" />
        <rect x="4" y="4" width="8" height="8" fill="black" />
      </mask>
    </defs>
    <rect
      width="16"
      height="16"
      fill="currentColor"
      mask={`url(#${id}-cutout)`}
    />
  </>
);
