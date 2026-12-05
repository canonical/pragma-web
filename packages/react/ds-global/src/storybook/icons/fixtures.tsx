import type { ComponentType } from "react";
import * as glyphs from "../../lib/component/Icon/glyphs/index.js";
import type { IconComponentProps } from "../../lib/component/Icon/index.js";

/** Names the generated component of an icon: `"arrow-down"` → `"ArrowDownIcon"`. */
export const formatComponentName = (icon: string): string =>
  `${icon
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("")}Icon`;

/** Finds the generated component of a built-in icon. */
export const findGlyph = (icon: string): ComponentType<IconComponentProps> =>
  (glyphs as Record<string, ComponentType<IconComponentProps>>)[
    formatComponentName(icon)
  ];
