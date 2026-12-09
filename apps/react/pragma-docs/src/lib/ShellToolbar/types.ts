/** One of Pragma's three product contexts, by its root class. */
export type Tier = "site" | "docs" | "app";

export interface ShellToolbarProps {
  /** Whether the baseline grid is drawn over the page. */
  readonly baseline: boolean;
  readonly onBaselineChange: (baseline: boolean) => void;
  /** The product context the frame renders in. */
  readonly tier: Tier;
  readonly onTierChange: (tier: Tier) => void;
  /** Extra classes for the toolbar. */
  readonly className?: string;
}
