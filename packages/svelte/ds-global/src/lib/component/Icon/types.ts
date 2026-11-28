import type { IconName } from "@canonical/ds-assets";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

type BaseProps = Omit<SvelteHTMLElements["svg"], "children">;

/** Props for the Icon component, extending the native props of its `<svg>` root. */
export interface IconProps extends BaseProps {
  /**
   * Name of the icon, a built-in `@canonical/ds-assets` icon or one an
   * application declares in `CustomIcons`. Instances with the same name
   * inside an `IconProvider` share one `<symbol>`.
   */
  icon: IconName;
  /**
   * The icon's SVG content, drawn in a 16x16 viewBox with `currentColor`
   * fills. Receives the symbol id: prefix any id inside the content with it
   * (`id="{id}-mask"`, `mask="url(#{id}-mask)"`), so two copies of the
   * symbol never share an id.
   */
  children: Snippet<[id: string]>;
}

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

/** Props for the IconProvider component. */
export interface IconProviderProps {
  /** The content whose icons share their symbols. */
  children: Snippet;
}

/**
 * The icon instances inside one `IconProvider`, grouped by icon name. The
 * first instance of a name, the leader, stamps the `<symbol>`; the others
 * reference it.
 */
export interface IconRegistry {
  /** Adds an instance of the named icon. */
  register(icon: string, instance: symbol): void;
  /** Removes an instance of the named icon. */
  unregister(icon: string, instance: symbol): void;
  /** Whether the instance is the first registered one of its icon. */
  isLeader(icon: string, instance: symbol): boolean;
}
