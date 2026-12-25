import type { ReactNode, RefObject } from "react";
import type { QueryChipPartContextValue } from "../common/types.js";
import type { QueryChipRemoveEvent, QueryChipSeverity } from "../types.js";

/** What the hook works from: the chip's parts, then its options. */
export type UseQueryChipProps = readonly [
  children: ReactNode,
  options?: {
    /** Whether the chip is disabled. */
    disabled?: boolean | undefined;
    /** The chip's id, which names its toolbar item. */
    id?: string | undefined;
    /** The whole clause, spoken. */
    label?: string | undefined;
    /** The chip's Severity value. */
    severity?: QueryChipSeverity | undefined;
    /** Called by the remove control. */
    onRemove?: ((event: QueryChipRemoveEvent) => void) | undefined;
    /** The remove link's address. */
    removeHref?: string | undefined;
    /** The remove control's accessible name. */
    removeLabel?: string | undefined;
  },
];

/** One part, with what the chip tells it. */
export type UseQueryChipPart = {
  /** Stable across renders. */
  key: string;
  /** The part as the host gave it. */
  node: ReactNode;
  /** What the part reads from the chip. */
  context: QueryChipPartContextValue;
};

/** A plain-text Segment's description, which the chip renders. */
export type UseQueryChipDescription = {
  /** Stable across renders. */
  key: string;
  /** The id description references point at. */
  id: string;
  /** The description. */
  text: string;
  /** Whether a description reference speaks it, so it renders hidden. */
  isReferenced: boolean;
};

/** What QueryChip renders. */
export type UseQueryChipResult = {
  /** The parts, in order. */
  parts: UseQueryChipPart[];
  /** The plain-text Segments' descriptions, rendered after the last part. */
  descriptions: UseQueryChipDescription[];
  /** The body's group role and name, while a part is interactive. */
  groupProps: {
    role?: "group";
    "aria-label"?: string | undefined;
  };
  /** The remove control's props, shared by its link and button forms. */
  removeProps: {
    className: string;
    "aria-label": string | undefined;
    "aria-describedby": string | undefined;
    tabIndex?: 0 | -1;
    "data-control"?: string | undefined;
    onClick: (event: QueryChipRemoveEvent) => void;
  };
  /** The remove control's ref in its link form. */
  removeLink: RefObject<HTMLAnchorElement | null>;
  /** The remove control's ref in its button form. */
  removeButton: RefObject<HTMLButtonElement | null>;
  /** Whether the remove control is a link: an address, and enabled. */
  isRemoveLink: boolean;
  /** Whether the remove button is inert: disabled, or before scripts run. */
  isRemoveInert: boolean;
};
