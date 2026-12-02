import type { ComponentType, ReactElement } from "react";
import * as glyphs from "../../lib/component/Icon/glyphs/index.js";
import type { IconComponentProps } from "../../lib/component/Icon/index.js";

/** A filled square: the simplest icon content. */
export const square = (
  <path d="M1 1h14v14H1z" fill="currentColor" />
) satisfies ReactElement;

/**
 * A square with a square hole, cut by a mask: content that holds an id of
 * its own, prefixed with the symbol id.
 */
export const masked = (id: string): ReactElement => (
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

/** `"arrow-down"` → `"ArrowDownIcon"`, the generated component's name. */
export const componentNameOf = (icon: string): string =>
  `${icon
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("")}Icon`;

/** The generated component of a built-in icon. */
export const glyphOf = (icon: string): ComponentType<IconComponentProps> =>
  (glyphs as Record<string, ComponentType<IconComponentProps>>)[
    componentNameOf(icon)
  ];
