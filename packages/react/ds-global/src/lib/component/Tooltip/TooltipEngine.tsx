import {
  type CSSProperties,
  cloneElement,
  type FocusEvent,
  isValidElement,
  type PointerEvent,
  type ReactElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  type DisableableElement,
  useIsMounted,
  useWindowFitment,
} from "../../hooks/index.js";
import useTooltipState from "./hooks/useTooltipState.js";
import Tooltip from "./Tooltip.js";
import type { TooltipEngineProps } from "./types.js";
import { supportsAnchorPositioning, toAnchorPlacement } from "./utils/index.js";

import "./styles.css";

const componentCssClassName = "ds tooltip-area";

const isDisabled = (event: { target: EventTarget }) =>
  Boolean((event.target as DisableableElement)?.disabled);

/**
 * The tooltip engine: wraps a target element with a hover/focus tooltip. It
 * opens after a delay on hover or keyboard focus, closes on pointer leave,
 * blur or Escape, keeps only one tooltip open at a time, and points the arrow
 * at the target. Touch input never opens it.
 *
 * The message is rendered beside the target, on the server too, as a manual
 * popover that is shown in the top layer while open. Without JavaScript the
 * stylesheet opens it while the target is hovered or holds focus. CSS anchor
 * positioning tethers it to the target where the browser supports it;
 * elsewhere, and for aligned placements or a `parentElement`, the window
 * fitment places it by script.
 * {@link withTooltip} builds on this; render it directly when the message
 * must follow prop state (e.g. a toggle whose tooltip names the current
 * action).
 *
 * `import { TooltipEngine } from "@canonical/react-ds-global";`
 */
const TooltipEngine = ({
  children,
  style,
  className,
  Message,
  icon,
  open: openProp,
  isOpen: isOpenProp,
  activateDelay,
  deactivateDelay,
  onShow,
  onHide,
  onEnter,
  onLeave,
  onFocus,
  onBlur,
  closeOnEscape = true,
  closeOnOutsideClick: _closeOnOutsideClick,
  returnFocus: _returnFocus,
  distance = "16px",
  gutter = "24px",
  maxWidth = "284px",
  autoFit = true,
  targetElementId,
  targetElementClassName,
  targetElementStyle,
  messageElementClassName,
  messageElementStyle,
  parentElement,
  ...props
}: TooltipEngineProps): ReactElement => {
  const isServer = typeof window === "undefined";
  const popupId = useId();
  const placement = toAnchorPlacement(props.preferredDirections);
  const {
    isOpen: isOpenInternal,
    skipTransition,
    scheduleShow,
    scheduleHide,
    hide,
  } = useTooltipState({
    activateDelay,
    deactivateDelay,
    onShow,
    onHide,
  });

  // `open` (or the `isOpen` alias) makes the tooltip controlled: a boolean
  // overrides hover/focus so the tooltip stays in the given state.
  const controlledOpen = openProp ?? isOpenProp;
  const isControlled = typeof controlledOpen === "boolean";
  const isOpen = isControlled ? controlledOpen : isOpenInternal;

  // Until it mounts the engine cannot tell what the browser supports, so the
  // server and first client render take the CSS placement, which the
  // stylesheet applies only where anchor positioning works. After mount the
  // script places a tooltip the stylesheet cannot: an aligned one, one moved
  // into `parentElement` (out of reach of its trigger's anchor name), one with
  // a gutter per edge, or any in a browser without anchor positioning.
  const mounted = useIsMounted();
  const anchored =
    !mounted ||
    (placement.centred &&
      !parentElement &&
      !gutter.trim().includes(" ") &&
      supportsAnchorPositioning());

  const { targetRef, popupRef, popupPositionStyle, bestPosition, arrowOffset } =
    useWindowFitment<HTMLElement, HTMLSpanElement>({
      ...props,
      distance,
      gutter,
      maxWidth,
      autoFit,
      isOpen,
    });

  // The fitment measures the message only when the script places it; while
  // CSS places it the fitment has no popup and stays idle.
  const [message, setMessage] = useState<HTMLSpanElement | null>(null);
  const messageRef = useCallback(
    (node: HTMLSpanElement | null) => {
      popupRef.current = anchored ? null : node;
      setMessage(node);
    },
    [anchored, popupRef],
  );

  // A scripted placement is revealed only once it has been resolved. Until
  // `bestPosition` exists the popup would render at the fallback top:0/left:0
  // with no placement class (and so no arrow); gating the reveal on it means
  // that unpositioned frame stays hidden and never paints, and the open
  // transition always runs from an anchored spot.
  const isVisible = isOpen && (anchored || Boolean(bestPosition));

  // The open message is shown as a popover, in the top layer, so it escapes
  // clipping, scrolling and stacking ancestors without a portal.
  useEffect(() => {
    if (!message || typeof message.showPopover !== "function") return;
    const isShown = message.matches(":popover-open");
    if (isVisible && !isShown) message.showPopover();
    if (!isVisible && isShown) message.hidePopover();
  }, [message, isVisible]);

  // The pointer that last pressed the trigger. A tap focuses the trigger, and
  // touch input must not open the tooltip, so focus that follows a touch press
  // is ignored until the trigger blurs.
  const lastPointerType = useRef<string | null>(null);

  const handlePointerDown = useCallback((event: PointerEvent) => {
    lastPointerType.current = event.pointerType;
  }, []);

  const handlePointerEnter = useCallback(
    (event: PointerEvent) => {
      if (isServer || event.pointerType === "touch" || isDisabled(event)) {
        return;
      }
      if (!isControlled) scheduleShow();
      onEnter?.(event);
    },
    [isServer, isControlled, scheduleShow, onEnter],
  );

  const handlePointerLeave = useCallback(
    (event: PointerEvent) => {
      if (isServer || event.pointerType === "touch" || isDisabled(event)) {
        return;
      }
      if (!isControlled) scheduleHide();
      onLeave?.(event);
    },
    [isServer, isControlled, scheduleHide, onLeave],
  );

  const handleFocus = useCallback(
    (event: FocusEvent) => {
      if (isServer) return;
      if (!isControlled && lastPointerType.current !== "touch") scheduleShow();
      onFocus?.(event);
    },
    [isServer, isControlled, scheduleShow, onFocus],
  );

  const handleBlur = useCallback(
    (event: FocusEvent) => {
      if (isServer) return;
      lastPointerType.current = null;
      if (!isControlled) scheduleHide();
      onBlur?.(event);
    },
    [isServer, isControlled, scheduleHide, onBlur],
  );

  // Escape closes the tooltip without moving focus.
  useEffect(() => {
    if (isServer || isControlled || !closeOnEscape || !isOpen) return;

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isServer, isControlled, closeOnEscape, isOpen, hide]);

  // The always-on arrow offset keeps the arrow pointing at the target centre
  // for every placement, not only when auto-fit clamps.
  const arrowStyle: CSSProperties = arrowOffset
    ? {
        [arrowOffset.axis === "x"
          ? "--tooltip-arrow-offset-left"
          : "--tooltip-arrow-offset-top"]: `${arrowOffset.offset}px`,
      }
    : {};

  // The description is announced from the focusable trigger itself, so a
  // single element child is given the reference directly, merged with any it
  // already carries.
  const target = isValidElement<{ "aria-describedby"?: string }>(children)
    ? cloneElement(children, {
        "aria-describedby": [children.props["aria-describedby"], popupId]
          .filter(Boolean)
          .join(" "),
      })
    : children;

  const messageStyle: CSSProperties = anchored
    ? ({
        ...messageElementStyle,
        maxWidth,
        "--tooltip-distance": distance,
        "--tooltip-gutter": gutter,
        "--tooltip-position-try-fallbacks": placement.fallbacks,
      } as CSSProperties)
    : { ...messageElementStyle, ...popupPositionStyle, ...arrowStyle };

  const TooltipMessageElement = (
    <Tooltip
      id={popupId}
      popover="manual"
      className={[
        anchored ? placement.side : bestPosition?.positionName,
        messageElementClassName,
      ]
        .filter(Boolean)
        .join(" ")}
      icon={icon}
      data-transition={skipTransition && !isOpen ? "none" : undefined}
      // Moving the pointer onto the tooltip keeps it open.
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      ref={messageRef}
      style={messageStyle}
      isOpen={isVisible}
    >
      {Message}
    </Tooltip>
  );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the wrapper forwards pointer/focus to the tooltip trigger
    <span
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      style={style}
      // Once hydrated the engine owns the open state, so the stylesheet's
      // script-free hover and focus opening stands down.
      data-hydrated={mounted ? "" : undefined}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onPointerDown={handlePointerDown}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      <span
        id={targetElementId}
        style={targetElementStyle}
        className={["target", targetElementClassName].filter(Boolean).join(" ")}
        ref={targetRef}
        aria-describedby={popupId}
      >
        {target}
      </span>
      {/*
        The message renders in place, so the server markup carries it. Only a
        given `parentElement` takes it elsewhere, after mount, so the server
        and first client render agree.
      */}
      {mounted && parentElement
        ? createPortal(TooltipMessageElement, parentElement)
        : TooltipMessageElement}
    </span>
  );
};

export default TooltipEngine;
