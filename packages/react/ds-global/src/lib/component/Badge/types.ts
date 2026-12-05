import type { ModifierFamily } from "@canonical/ds-types";
import type {
  HumanizeNumberOptions,
  PluralizeOptions,
} from "@canonical/ds-utils";
import type { ComponentProps } from "react";

type OwnProps = {
  /**
   * Numeric value to be displayed.
   */
  value: number;

  /**
   * Severity modifier for the badge, reflecting a condition.
   * - "information": Informative
   * - "warning": Cautionary
   * - "error": Negative
   *
   * When omitted, the badge uses its default styling. A count of finished
   * operations takes the Lifecycle class instead, such as
   * `className="completed"`.
   */
  severity?: ModifierFamily<"severity">;

  /**
   * Options for humanizing the numeric value displayed in the badge.
   */
  humanizeOptions?: HumanizeNumberOptions;

  /**
   * Options for the pluralization of the item being counted.
   */
  pluralizeOptions?: PluralizeOptions;
};

export type BadgeProps = OwnProps &
  Omit<ComponentProps<"span">, keyof OwnProps>;

export type UseBadgeProps = Pick<
  BadgeProps,
  "value" | "humanizeOptions" | "pluralizeOptions"
>;

/**
 * Result of the useBadge hook.
 * Contains the formatted display value and ARIA label for accessibility.
 */
export interface UseBadgeResult {
  /** Formatted value to be displayed in the badge */
  displayValue: string | number;
  /** Title attribute, for displaying additional context about the badge on hover */
  title: string;
}
