import type { ComponentProps, CSSProperties, ReactNode } from "react";
import type {
  UseDisclosureProps,
  WindowFitmentSide,
} from "../../hooks/index.js";

/**
 * The full option surface of the tooltip engine that `withTooltip` owns:
 * everything the wrapped component's tooltip accepts, including the target
 * `children` and the `Message`. Consumers use {@link WithTooltipOptions}
 * (this minus `children`/`Message`); this internal shape exists so the engine
 * and the HOC share one prop definition.
 */
export interface TooltipEngineProps extends Omit<UseDisclosureProps, "mode"> {
  /**
   * The target element to which the tooltip should be attached.
   * This can be any valid React element.
   */
  children: ReactNode;
  /**
   * The content of the tooltip. This can be a string or any valid React node.
   */
  Message: ReactNode;
  /**
   * An optional leading icon for the tooltip, rendered before the message
   * (16px glyph, dimension-100 gap). Purely decorative.
   */
  icon?: ReactNode;
  /**
   * Force the tooltip open (or closed), overriding hover/focus. When a boolean
   * is passed the tooltip is fully controlled and ignores pointer/keyboard —
   * useful for stories, visual tests, or driving the tooltip from outside.
   * Leave undefined for the default hover behaviour.
   */
  open?: boolean;
  /** Styles applied to the tooltip area */
  style?: CSSProperties;
  /** Class name applied to the tooltip area */
  className?: string;
  /** ID applied to the target element */
  targetElementId?: string;
  /** Class name applied to the target element */
  targetElementClassName?: string;
  /** Style object applied to the target element */
  targetElementStyle?: CSSProperties;
  /** Class name applied to the tooltip/message element */
  messageElementClassName?: string;
  /** Styles applied to the tooltip/message element */
  messageElementStyle?: CSSProperties;
  /**
   * An element to move the tooltip into after mount. When not provided, the
   * tooltip renders beside its target, on the server too, and is shown in
   * the top layer as a popover. A moved tooltip is placed by script, as it is
   * out of reach of its target's anchor name.
   */
  parentElement?: HTMLElement;
}

/**
 * Where the stylesheet places a tooltip with CSS anchor positioning, as
 * derived from its preferred placements.
 */
export interface AnchorPlacement {
  /** The preferred side, set on the tooltip as a class. */
  side: WindowFitmentSide;
  /**
   * The other sides in order, as a `position-try-fallbacks` list of the
   * stylesheet's `@position-try` rules, or `none`.
   */
  fallbacks: string;
  /**
   * Whether every placement is centred on its side. CSS places only centred
   * tooltips; aligned ones are placed by script.
   */
  centred: boolean;
}

export interface UseTooltipStateProps {
  /** Delay in milliseconds before opening. Defaults to 400. */
  activateDelay?: number;
  /** Delay in milliseconds before closing. Defaults to 400. */
  deactivateDelay?: number;
  /** Called when the tooltip opens. */
  onShow?: () => void;
  /** Called when the tooltip closes. */
  onHide?: () => void;
}

export interface UseTooltipStateResult {
  /** Whether the tooltip is open. */
  isOpen: boolean;
  /**
   * Whether the last close skipped the exit transition, because another
   * tooltip opened in its place.
   */
  skipTransition: boolean;
  /** Opens after the activate delay, or at once while another tooltip is open. */
  scheduleShow: () => void;
  /** Closes after the deactivate delay, cancelling a pending open. */
  scheduleHide: () => void;
  /** Closes at once. */
  hide: () => void;
}

/**
 * The tooltip options for {@link withTooltip}: everything the tooltip engine
 * accepts except the wrapped content and the message (which are supplied
 * separately). Includes `open` (force the tooltip open/closed — handy for
 * stories), `icon`, `preferredDirections`, `distance`, `autoFit`, `maxWidth`,
 * timing, etc.
 */
export type WithTooltipOptions = Omit<
  TooltipEngineProps,
  "children" | "Message"
>;
type OwnProps = {
  /** Child elements */
  children: ReactNode;
  /**
   * An optional leading icon, rendered before the text and top-aligned with the
   * first line (16px glyph, dimension-100 gap). Pass any glyph node
   * (e.g. an icon component such as `<InformationIcon />`).
   */
  icon?: ReactNode;
  /** Whether the tooltip is open or not */
  isOpen?: boolean;
  /** The z-index of the tooltip */
  zIndex?: number;
};

/**
 * Props for the Tooltip message element, extending the native props of its
 * `<span>` root — so `id`, `className`, `style`, `ref`, and native handlers such
 * as `onPointerEnter`/`onFocus` are all forwarded to the DOM node.
 */
export type TooltipProps = OwnProps &
  Omit<ComponentProps<"span">, keyof OwnProps>;
