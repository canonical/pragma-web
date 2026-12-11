import type { ModifierFamily } from "@canonical/ds-types";
import type { SvelteHTMLElements } from "svelte/elements";

type BaseProps = Omit<SvelteHTMLElements["span"], "children">;

export interface BadgeProps extends BaseProps {
  /**
   * Drives the background via the severity modifier family.
   * - `"information"`: neutral, informative
   * - `"warning"`: cautionary status
   * - `"error"`: negative status
   */
  severity?: ModifierFamily<"severity">;
  value: number;
  formatter?: { format: (value: number) => string };
  capped?: boolean;
}
