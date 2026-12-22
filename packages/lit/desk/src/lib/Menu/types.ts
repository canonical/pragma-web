import type { Item } from "@canonical/ds-types";

export type Presentation = "plain" | "groups" | "ids" | "both";
/** `Omit` applied to each member of a union, so `Item`'s identity union survives. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;
// An intersection rather than a conditional type over `Item`: TypeScript 6,
// which Storybook's Web Components docgen reads, rejects a conditional alias
// that refers to itself, where TypeScript 7 accepts it.
export type DeskItem = DistributiveOmit<Item, "items"> & {
  /** Overrides the default of drilling into root pages and expanding deeper branches. */
  icon?: string;
  mode?: "tree" | "drill";
  items?: DeskItem[];
};
export interface MenuProps {
  base: string;
  items: DeskItem[];
  presentation: Presentation;
  current: string;
  storageKey: string;
  label: string;
  searchable: boolean;
  collapsed: boolean;
}
