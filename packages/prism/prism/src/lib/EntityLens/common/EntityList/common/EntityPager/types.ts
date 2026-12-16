import type { ComponentProps } from "react";

type EntityPagerOwnProps = {
  /** The lens's list route. */
  readonly name: string;
  /** The list's name: the links are "its pages". */
  readonly label: string;
  /** The cursor of the page's first thing, when there is a page before. */
  readonly previous: string | null | undefined;
  /** The cursor of the page's last thing, when there is a page after. */
  readonly next: string | null | undefined;
};

export type EntityPagerProps = EntityPagerOwnProps &
  Omit<ComponentProps<"nav">, keyof EntityPagerOwnProps>;
