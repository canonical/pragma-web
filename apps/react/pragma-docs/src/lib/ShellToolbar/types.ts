import type { PageVariant } from "./variants.js";

/** One of Pragma's three product contexts, by its root class. */
export type Tier = "site" | "docs" | "app";

export interface ShellToolbarProps {
  /** Whether the baseline grid is drawn over the page. */
  readonly baseline: boolean;
  readonly onBaselineChange: (baseline: boolean) => void;
  /** The product context the frame renders in. */
  readonly tier: Tier;
  readonly onTierChange: (tier: Tier) => void;
  /**
   * The variants the current page declares, for the Version select. The
   * select shows only when there are some.
   */
  readonly variants?: readonly PageVariant[];
  /** The id of the variant the page shows now. */
  readonly variant?: string;
  readonly onVariantChange?: (id: string) => void;
  /** Extra classes for the toolbar. */
  readonly className?: string;
}
