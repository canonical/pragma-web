import type { ReactNode } from "react";
import type { ButtonProps } from "../../component/Button/index.js";

/** An accessible name: `aria-label`, `aria-labelledby`, or both. */
type AccessibleName =
  | {
      /** The accessible name. */
      "aria-label": string;
      /** The id of an element whose text names the button. */
      "aria-labelledby"?: string;
    }
  | {
      /** The accessible name. */
      "aria-label"?: string;
      /** The id of an element whose text names the button. */
      "aria-labelledby": string;
    };

/** The stand-in's own props; the rest are Button's. */
type OwnProps = {
  /** The icon element, such as `<CloseIcon />`: the button's only visible content. */
  icon: ReactNode;
  /** No visible children: name it with `aria-label` or `aria-labelledby`. */
  children?: never;
} & AccessibleName;

/**
 * IconButton's props, copied: Button's props with a required `icon` and
 * accessible name, no children and no `variant`.
 */
export type IconButtonStandInProps = OwnProps &
  Omit<ButtonProps, keyof OwnProps | "variant">;
