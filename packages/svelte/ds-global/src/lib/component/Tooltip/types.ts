import type { Placement } from "@floating-ui/dom";
import type { Snippet } from "svelte";
import type { Attachment } from "svelte/attachments";
import type { SvelteHTMLElements } from "svelte/elements";

type BaseProps = Omit<SvelteHTMLElements["div"], "children">;

export type TooltipPlacementSide =
  "inline-start" | "inline-end" | "block-start" | "block-end";
export type TooltipPreferredDirection =
  | TooltipPlacementSide
  | { side: TooltipPlacementSide; align: "start" | "center" | "end" };
export type TooltipWritingDirection = "ltr" | "rtl";

export type TooltipTriggerProps = {
  "aria-describedby": string;
  [key: symbol]: Attachment<HTMLElement>;
};

export interface TooltipProps extends BaseProps {
  /** Reference to the tooltip's root element. */
  ref?: HTMLDivElement;
  /** Content displayed inside the tooltip. */
  children: Snippet;
  /** An optional decorative leading icon. */
  icon?: Snippet;
  /**
   * Whether the tooltip is visible.
   * @default false
   */
  isOpen?: boolean;
  /**
   * Override the z-index of the tooltip.
   * @default 1000
   */
  zIndex?: number;
  /** Placement of the tooltip relative to the target element */
  position: Placement;
  /**
   * The maximum width of the tooltip.
   * Can be a CSS width value (e.g., '300px', '50%').
   * @default "284px"
   */
  maxWidth?: string;
}

export interface TooltipEngineProps
  extends Omit<
    TooltipProps,
    "isOpen" | "position" | "ref" | "onblur" | "onfocus"
  > {
  /** The trigger element for the tooltip. */
  trigger: Snippet<[triggerProps: TooltipTriggerProps]>;
  /**
   * Force the tooltip open (or closed), overriding hover/focus. When a boolean
   * is passed the tooltip is fully controlled and ignores pointer/keyboard —
   * useful for stories, visual tests, or driving the tooltip from outside.
   * Leave undefined for the default hover behaviour.
   */
  open?: boolean;
  /**
   * Override the writing direction used to resolve logical placements.
   * Defaults to the document's `<html dir>`.
   */
  direction?: TooltipWritingDirection;
  /** Called when the tooltip is shown. */
  onshow?: () => void;
  /** Called when the tooltip is hidden. */
  onhide?: () => void;
  /**
   * Ordered preferred placements.
   *
   * @default ["block-start", "block-end", "inline-start", "inline-end"]
   * Resolves to top, bottom, left, right in LTR.
   */
  preferredDirections?: TooltipPreferredDirection[];
  /**
   * When true, the tooltip uses only the first entry in `preferredDirections`
   * and tries automatic fallbacks if it does not fit. When false, it tries
   * only the listed directions, in order.
   *
   * @default true
   */
  autoFit?: boolean;
  /**
   * Whether the popup closes when the Escape key is pressed. Defaults to true.
   *
   * @default true
   */
  closeOnEscape?: boolean;
  /**
   * Delay in milliseconds before showing the tooltip after the user hovers or focuses the trigger element.

   * @default 400
   */
  activateDelay?: number;
  /**
   * Delay in milliseconds before hiding the tooltip after the user stops hovering or focusing the trigger element.

   * @default 400
   */
  deactivateDelay?: number;
  /**
   * The distance, in pixels between the target and the popup.
   * @TODO support non-px units. E.G., someone should be able to request '1em`.
   *
   * @default "16px"
   */
  distance?: string;
  /**
   * Collision padding around the viewport, even when autoFit is false.
   * Accepts one to four pixel values in CSS padding order (e.g. "8px 16px").
   *
   * @default "24px"
   */
  gutter?: string;
}
