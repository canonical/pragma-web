import type { Item } from "@canonical/ds-types";

export type Presentation = "plain" | "groups" | "ids" | "both";
type Branch<T> = T extends Item
  ? Omit<T, "items"> & {
      /** Overrides the default of drilling into root pages and expanding deeper branches. */
      icon?: string;
      mode?: "tree" | "drill";
      items?: DeskItem[];
    }
  : never;
export type DeskItem = Branch<Item>;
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
