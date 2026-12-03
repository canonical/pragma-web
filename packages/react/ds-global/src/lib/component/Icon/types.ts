import type { IconName } from "@canonical/ds-assets";
import type { ComponentProps, ReactNode } from "react";

type OwnProps = {
  /**
   * Name of the icon, a built-in `@canonical/ds-assets` icon or one an
   * application declares in `CustomIcons`. Instances with the same name
   * inside an `IconProvider` share one `<symbol>`.
   */
  icon: IconName;
  /**
   * The icon's SVG content, drawn in a 16x16 viewBox with `currentColor`
   * fills. A function receives the symbol id: prefix any id inside the
   * content with it (`` id={`${id}-mask`} ``, `` mask={`url(#${id}-mask)`} ``),
   * so two copies of the symbol never share an id.
   */
  children: ReactNode | ((id: string) => ReactNode);
};

/** Props for the Icon component, extending the native props of its `<svg>` root. */
export type IconProps = OwnProps & Omit<ComponentProps<"svg">, keyof OwnProps>;

/**
 * Props for a component that renders one icon, such as the generated
 * `UserIcon` or an application's own icon built on `Icon`: everything of
 * `IconProps` except the name and the glyph, which the component fixes.
 *
 * Icons are decorative by default (`aria-hidden="true"`). Pass an
 * `aria-label` (or `aria-labelledby`) when the icon conveys meaning on its
 * own; it is then exposed as a named `img` element.
 */
export type IconComponentProps = Omit<IconProps, "icon" | "children">;
