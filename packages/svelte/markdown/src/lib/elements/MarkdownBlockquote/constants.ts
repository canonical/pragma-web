import type { AdmonitionKind } from "@canonical/markdown-core/draw";
import type { AnnouncementProps } from "@canonical/svelte-ds-global";

/**
 * How each admonition kind is presented: the severity of the announcement it
 * renders as (the design system has no success severity, so a tip is
 * information), and the heading it carries.
 *
 * The labels are English defaults. To translate them, or to present
 * admonitions differently, override `blockquote` in the components map.
 */
export const ADMONITION_PRESENTATION: Readonly<
  Record<
    AdmonitionKind,
    {
      readonly severity: NonNullable<AnnouncementProps["severity"]>;
      readonly label: string;
    }
  >
> = {
  note: { severity: "information", label: "Note" },
  tip: { severity: "information", label: "Tip" },
  important: { severity: "information", label: "Important" },
  warning: { severity: "warning", label: "Warning" },
  caution: { severity: "error", label: "Caution" },
};
