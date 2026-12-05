import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";
import type { UseDisclosureProps } from "../../hooks/index.js";

/**
 * Props for the tooltip engine: everything the tooltip accepts, the target
 * `children` and the `message`. The disclosure options (placement, timing,
 * callbacks) are those of the hover-mode disclosure that drives it.
 */
export interface TooltipEngineProps extends Omit<UseDisclosureProps, "mode"> {
  /**
   * The target element to which the tooltip is attached. It receives the
   * attributes that reference the tooltip; spread them onto the focusable
   * element so it is described by the tooltip.
   */
  children: Snippet<[TooltipTargetAttributes]>;
  /** The content of the tooltip. */
  message: Snippet;
  /**
   * An optional leading icon for the tooltip, rendered before the message
   * (a 16px glyph, spaced by `--tooltip-gap`). Purely decorative.
   */
  icon?: Snippet;
  /**
   * Force the tooltip open (or closed), overriding hover/focus. When a boolean
   * is passed the tooltip is fully controlled and ignores pointer/keyboard —
   * useful for stories, visual tests, or driving the tooltip from outside.
   * Leave undefined for the default hover behaviour.
   */
  open?: boolean;
  /** Styles applied to the tooltip area */
  style?: string;
  /** Class applied to the tooltip area */
  class?: SvelteHTMLElements["span"]["class"];
  /** ID applied to the target element */
  targetElementId?: string;
  /** Class applied to the target element */
  targetElementClass?: SvelteHTMLElements["span"]["class"];
  /** Styles applied to the target element */
  targetElementStyle?: string;
  /** Class applied to the tooltip/message element */
  messageElementClass?: SvelteHTMLElements["div"]["class"];
  /** Styles applied to the tooltip/message element */
  messageElementStyle?: string;
  /**
   * The element the tooltip is portalled into. Defaults to `document.body`,
   * resolved on the client only.
   */
  parentElement?: HTMLElement;
}

/**
 * The attributes the tooltip engine passes to its target snippet, for the
 * focusable element the tooltip describes.
 */
export interface TooltipTargetAttributes {
  /** The id of the tooltip message. */
  "aria-describedby": string;
}

export interface UseTooltipStateProps {
  /** Delay in milliseconds before opening. Defaults to 400. */
  activateDelay?: number;
  /** Delay in milliseconds before closing. Defaults to 400. */
  deactivateDelay?: number;
  /** Called when the tooltip opens. */
  onshow?: () => void;
  /** Called when the tooltip closes. */
  onhide?: () => void;
}

export interface UseTooltipStateResult {
  /** Whether the tooltip is open. */
  readonly isOpen: boolean;
  /**
   * Whether the last close skipped the exit transition, because another
   * tooltip opened in its place.
   */
  readonly skipTransition: boolean;
  /** Opens after the activate delay, or at once while another tooltip is open. */
  scheduleShow: () => void;
  /** Closes after the deactivate delay, cancelling a pending open. */
  scheduleHide: () => void;
  /** Closes at once. */
  hide: () => void;
}

type BaseProps = Omit<SvelteHTMLElements["div"], "children">;

/**
 * Props for the Tooltip message element, extending the native props of its
 * `<div>` root — so `id`, `class`, `style`, attachments and native handlers
 * such as `onpointerenter`/`onfocus` are all forwarded to the DOM node.
 */
export interface TooltipProps extends BaseProps {
  /** The message. */
  children: Snippet;
  /**
   * An optional leading icon, rendered before the text and top-aligned with the
   * first line (a 16px glyph, spaced by `--tooltip-gap`). Pass any glyph (e.g. an
   * icon component such as `<InformationIcon />`, or inline SVG).
   */
  icon?: Snippet;
  /** Whether the tooltip is open or not */
  isOpen?: boolean;
  /** The z-index of the tooltip */
  zIndex?: number;
}
