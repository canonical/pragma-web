import type { IconName } from "@canonical/ds-assets";
import type { ComponentProps, ReactNode } from "react";

type OwnProps = {
  /** The row's label, composed via children. */
  children?: ReactNode;
  /** Leading icon (start slot), by ds-assets icon name. */
  icon?: IconName;
  /** Whether the row is interactive. */
  disabled?: boolean;
  /** Whether the secondary navigation pane this row opens is showing. */
  open?: boolean;
  /** Whether the current page is in this row's secondary navigation. */
  active?: boolean;
  /** id of the secondary navigation pane, referenced while it shows. */
  controls?: string;
  /** Called when the row is activated, to open or close its pane. */
  onToggle?: () => void;
};

/** The native attributes go to the row's `<li>`. */
export type ItemSecondaryProps = OwnProps &
  Omit<ComponentProps<"li">, keyof OwnProps>;
