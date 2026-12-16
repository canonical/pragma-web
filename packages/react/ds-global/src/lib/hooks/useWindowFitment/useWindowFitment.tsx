import {
  type CSSProperties,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useResizeObserver } from "../useResizeObserver/index.js";
import { useWindowDimensions } from "../useWindowDimensions/index.js";
import type {
  ArrowOffset,
  BestPosition,
  UseWindowFitmentProps,
  UseWindowFitmentResult,
  WindowFitmentPlacement,
  WindowFitmentSide,
} from "./types.js";
import {
  coercePlacement,
  computeArrowOffset,
  findBestPosition,
  resolveLogicalPlacement,
} from "./utils/index.js";

/**
 * Read the document's writing direction from the root `<html>` element — the
 * single source of truth for the app's locale direction. Since the popup is
 * portalled under `<html>` too, both the positioning and any CSS keyed on
 * `html[dir="rtl"]` (e.g. a mirrored caret) agree without per-element reads.
 * @note Impure — reads the DOM. Defaults `ltr` on the server.
 */
const readHtmlDirection = (): "ltr" | "rtl" => {
  if (typeof document === "undefined") return "ltr";
  return document.documentElement.dir === "rtl" ? "rtl" : "ltr";
};

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

const DEFAULT_PREFERRED_DIRECTIONS: readonly (
  | WindowFitmentSide
  | WindowFitmentPlacement
)[] = ["block-start", "block-end", "inline-start", "inline-end"];

/**
 * Places a popup beside its target, in the first preferred direction that
 * fits the viewport.
 *
 * @param options The fitment options.
 * @returns The refs to attach, the best position, the popup's style, its
 *   arrow offset and the resolved direction.
 * @note Impure: measures the DOM and observes `<html dir>`.
 */
export default function useWindowFitment<
  TTarget extends HTMLElement = HTMLElement,
  TPopup extends HTMLElement = HTMLDivElement,
>(
  ...[options = {}]: UseWindowFitmentProps
): UseWindowFitmentResult<TTarget, TPopup> {
  const {
    preferredDirections = DEFAULT_PREFERRED_DIRECTIONS,
    distance = "0px",
    gutter = "0px",
    maxWidth = "350px",
    resizeDelay = 150,
    scrollDelay = 150,
    isOpen,
    onBestPositionChange,
    autoFit = false,
    direction: directionProp,
  } = options;
  const isServer = typeof window === "undefined";
  // Refs are created as the concrete `TTarget`/`TPopup` the caller asks for
  // (default `HTMLElement`/`HTMLDivElement`); internally they are only read via
  // `getBoundingClientRect()`, common to every element.
  const targetRef = useRef<TTarget | null>(null);
  const popupRef = useRef<TPopup | null>(null);
  const prevBestPosition = useRef<BestPosition | undefined>(undefined);
  // Track the committed DOM elements from `targetRef`/`popupRef` in state so
  // ref attachment/detachment (e.g. deferred portals or conditional popups)
  // triggers `useResizeObserver` and `bestPosition` even when rects are 0×0.
  const [targetElement, setTargetElement] = useState<TTarget | null>(null);
  const [popupElement, setPopupElement] = useState<TPopup | null>(null);
  // Bumped when the anchored element's `dir` flips with no layout change, so the
  // logical→physical resolution re-runs (see the MutationObserver effect below).
  const [dirVersion, setDirVersion] = useState(0);

  const windowDimensions = useWindowDimensions({ resizeDelay, scrollDelay });
  const targetSize = useResizeObserver(targetElement);
  const popupSize = useResizeObserver(popupElement);

  useIsomorphicLayoutEffect(() => {
    if (targetElement !== targetRef.current) {
      setTargetElement(targetRef.current);
    }
    if (popupElement !== popupRef.current) {
      setPopupElement(popupRef.current);
    }
  });

  /** The distance, in pixels, between the target and the popup. */
  const distanceAsPixelsNumber = useMemo(
    () => Number.parseInt(distance, 10) || 0,
    [distance],
  );

  /** The bounds of the window, accounting for the `gutter` prop. */
  const bounds = useMemo(() => {
    const gutterValues = gutter
      .split(" ")
      .map((val) => Number.parseInt(val, 10));
    const topGutter = gutterValues[0] || 0;
    const rightGutter = gutterValues[1] || gutterValues[0] || 0;
    const bottomGutter = gutterValues[2] || gutterValues[0] || 0;
    const leftGutter =
      gutterValues[3] || gutterValues[1] || gutterValues[0] || 0;

    return {
      top: topGutter,
      left: leftGutter,
      right: windowDimensions.windowWidth - rightGutter,
      bottom: windowDimensions.windowHeight - bottomGutter,
    };
  }, [gutter, windowDimensions]);

  /** Normalise the mixed side/placement list once (bare side → centred). */
  const placements = useMemo(
    () => preferredDirections.map(coercePlacement),
    [preferredDirections],
  );

  /** The best possible position for the popup. */
  // biome-ignore lint/correctness/useExhaustiveDependencies: dirVersion and isOpen are deliberate re-resolution triggers — the memo reads document.documentElement.dir and live DOM rects (not tracked by React).
  const bestPosition: BestPosition | undefined = useMemo(() => {
    if (
      !isServer &&
      targetElement &&
      popupElement &&
      windowDimensions &&
      popupSize &&
      targetSize
    ) {
      // Resolve logical → physical BEFORE findBestPosition so positionName stays
      // a physical direction. The direction is the `direction` override if given,
      // else the document's <html dir>. Re-runs on resize/scroll/content (deps),
      // on ref attachment or open-state changes (targetElement, popupElement,
      // isOpen), and on an <html dir> flip (dirVersion, from the observer below).
      const dir = directionProp ?? readHtmlDirection();
      const physical = placements.map((p) => resolveLogicalPlacement(p, dir));
      return findBestPosition(
        targetElement.getBoundingClientRect(),
        popupElement.getBoundingClientRect(),
        physical,
        { distance: distanceAsPixelsNumber, bounds, autoFit },
      );
    }
  }, [
    placements,
    distanceAsPixelsNumber,
    bounds,
    autoFit,
    windowDimensions,
    popupSize,
    targetSize,
    targetElement,
    popupElement,
    isServer,
    directionProp,
    dirVersion,
    isOpen,
  ]);

  // Re-resolve when the document's <html dir> flips (a language toggle) with no
  // size/scroll change. A single observer on the root — the one source of truth.
  useEffect(() => {
    // Effects never run on the server.
    if (directionProp) return;
    const observer = new MutationObserver(() => setDirVersion((v) => v + 1));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["dir"],
    });
    return () => observer.disconnect();
  }, [directionProp]);

  /**
   * The arrow offset that keeps an arrow pointing at the target centre, computed
   * for every placement (not only when auto-fit clamps). Consumers without an
   * arrow ignore it.
   */
  const arrowOffset: ArrowOffset | undefined = useMemo(() => {
    if (
      isServer ||
      !bestPosition ||
      !targetElement ||
      !popupElement ||
      !targetSize ||
      !popupSize
    )
      return;
    // Use the SAME popup dimensions that drove this reposition (popupSize, the
    // observed size that `bestPosition` was recomputed from), not a fresh live
    // rect — otherwise the width the arrow centres against can differ from the
    // width the position was computed against, and the apex drifts a few px.
    // The width/height are all `computeArrowOffset` reads off the popup rect.
    const popupRect = {
      ...bestPosition.position,
      width: popupSize.width,
      height: popupSize.height,
    } as DOMRect;
    return computeArrowOffset(
      bestPosition.positionName,
      targetElement.getBoundingClientRect(),
      popupRect,
      // Authoritative placement — avoids the one-frame lag of the live popup rect.
      bestPosition.position,
    );
  }, [
    bestPosition,
    isServer,
    targetElement,
    popupElement,
    targetSize,
    popupSize,
  ]);

  /** Notify the consumer when the best position changes. */
  useEffect(() => {
    if (bestPosition?.positionName !== prevBestPosition.current?.positionName) {
      prevBestPosition.current = bestPosition;
      if (onBestPositionChange) onBestPositionChange(bestPosition);
    }
  }, [bestPosition, onBestPositionChange]);

  const fakeMargin = useMemo(() => {
    let side = "Top";
    switch (bestPosition?.positionName) {
      case "top":
        side = "Bottom";
        break;
      case "bottom":
        side = "Top";
        break;
      case "left":
        side = "Right";
        break;
      case "right":
        side = "Left";
        break;
    }
    return {
      [`margin${side}`]: `${distanceAsPixelsNumber}px`,
    };
  }, [bestPosition, distanceAsPixelsNumber]);

  /** The style object to be applied to the popup element. */
  const popupPositionStyle: CSSProperties = useMemo(
    () => ({
      maxWidth: maxWidth,
      top: bestPosition?.position?.top || 0,
      left: bestPosition?.position?.left || 0,
      // Fake margin around the popup to prevent a mouseleave event when moving from the target to the popup.
      ...fakeMargin,
    }),
    [bestPosition, maxWidth, fakeMargin],
  );

  // The resolved writing direction — the `direction` override, else <html dir>.
  // Exposed so a portalled popup can set `dir` on itself and any CSS keyed on
  // `[dir="rtl"]` (e.g. a mirrored caret) works despite the portal.
  // biome-ignore lint/correctness/useExhaustiveDependencies: dirVersion is a deliberate re-resolution trigger for the untracked document.documentElement.dir read.
  const direction = useMemo(
    () => directionProp ?? readHtmlDirection(),
    [directionProp, dirVersion],
  );

  return {
    targetRef,
    popupRef,
    bestPosition,
    popupPositionStyle,
    arrowOffset,
    direction,
  };
}
