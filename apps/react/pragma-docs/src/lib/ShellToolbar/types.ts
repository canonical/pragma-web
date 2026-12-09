import type { PageVariant } from "./variants.js";

/** One of Pragma's three product contexts, by its root class. */
export type Tier = "site" | "docs" | "app";

/** One choice in a toolbar menu. */
export interface ToolbarMenuOption<TValue extends string = string> {
  readonly value: TValue;
  readonly label: string;
}

export interface ToolbarMenuProps<TValue extends string = string> {
  /** The visible label, the menu's name and the first part of the trigger's. */
  readonly label: string;
  readonly options: readonly ToolbarMenuOption<TValue>[];
  /** The current value, shown on the trigger and checked in the menu. */
  readonly value: TValue;
  /** Called with a newly chosen value; choosing the current one is a no-op. */
  readonly onChange: (value: TValue) => void;
  /** Whether the menu is open; the toolbar keeps one open at a time. */
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /**
   * Whether another toolbar menu is open. This one then lists no options:
   * Pragma's menu moves keyboard focus to the first roving item it finds in
   * the whole document, which must be the open menu's.
   */
  readonly anotherOpen: boolean;
}

export interface ShellToolbarProps {
  /**
   * The page the toolbar sits on, such as its path. A new page closes an
   * open menu.
   */
  readonly page?: string;
  /** Whether the baseline grid is drawn over the page. */
  readonly baseline: boolean;
  readonly onBaselineChange: (baseline: boolean) => void;
  /** The product context the frame renders in. */
  readonly tier: Tier;
  readonly onTierChange: (tier: Tier) => void;
  /**
   * The variants the current page declares, for the Version menu. The
   * menu shows only when there are some.
   */
  readonly variants?: readonly PageVariant[];
  /** The id of the variant the page shows now. */
  readonly variant?: string;
  readonly onVariantChange?: (id: string) => void;
  /** Extra classes for the toolbar. */
  readonly className?: string;
}
