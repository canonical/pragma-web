import type { ComponentProps, ComponentType, ReactNode, Ref } from "react";
import type { LinkComponentProps, NavRoot } from "../../types.js";

type OwnProps = {
  /** Leaf rows for a mobile-only child page of a desktop disclosure. */
  childRows?: ReactNode;
  /** The pane's title, also the name of its navigation landmark. */
  title: string;
  /** Root whose direct children render as the pane's groups. */
  root?: NavRoot;
  /** Component used to render navigable items. Defaults to `"a"`. */
  LinkComponent?: ComponentType<LinkComponentProps> | "a";
  /** Live current location; resolves the active item. */
  currentUrl?: string;
  /**
   * The back button's text. The button shows at the small breakpoint and
   * below, where the pane replaces the primary navigation. Defaults to
   * `"Back"`.
   */
  backLabel?: string;
  /** Ref to the back button, to move focus onto it when the pane opens. */
  backRef?: Ref<HTMLButtonElement>;
  /** Called when the back button is activated, to close the pane. */
  onBack?: () => void;
};

export type SecondaryNavigationProps = OwnProps &
  Omit<ComponentProps<"div">, keyof OwnProps | "children">;
