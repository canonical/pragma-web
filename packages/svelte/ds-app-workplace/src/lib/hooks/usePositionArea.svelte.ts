// Mirrors usePositionArea in ds-app-launchpad, which this tier cannot depend on.
import type {
  ComputePositionConfig,
  ComputePositionReturn,
  Placement,
} from "@floating-ui/dom";
import { autoUpdate, computePosition, flip } from "@floating-ui/dom";
import type { Attachment } from "svelte/attachments";
import { useIsMounted } from "./useIsMounted.svelte.js";

export const positionAreaFallbackMap = {
  /*

  +---+---+---+
  | 1 | 2 | 3 |
  +---+---+---+
  | 4 |   | 5 |
  +---+---+---+
  | 6 | 7 | 8 |
  +---+---+---+

  */
  "block-start": "top", // spans 1, 2, 3
  "block-end": "bottom", // spans 6, 7, 8
  "block-start span-inline-start": "top-end", // spans 1, 2
  "block-start span-inline-end": "top-start", // spans 2, 3
  "block-end span-inline-start": "bottom-end", // spans 6, 7
  "block-end span-inline-end": "bottom-start", // spans 7, 8
  "inline-start": "left", // spans 1, 4, 6
  "inline-end": "right", // spans 3, 5, 8
  "inline-start span-block-start": "left-end", // spans 1, 4
  "inline-start span-block-end": "left-start", // spans 4, 6
  "inline-end span-block-start": "right-end", // spans 3, 5
  "inline-end span-block-end": "right-start", // spans 5, 8
} as const satisfies Record<string, Placement>;

export type PositionArea = keyof typeof positionAreaFallbackMap;

/**
 * A subset of `position-try-fallbacks` values that should cover the most common
 * fallback strategies.
 */
export type PositionTryFallbacks =
  | "flip-inline"
  | "flip-block"
  | "flip-inline flip-block"
  | "flip-inline, flip-block"
  | "flip-block, flip-inline"
  | "flip-inline, flip-inline flip-block"
  | "flip-block, flip-inline flip-block"
  | "flip-inline, flip-block, flip-inline flip-block"
  | "flip-block, flip-inline, flip-inline flip-block";

/**
 * Positions a floating target relative to a trigger with CSS `position-area`
 * when available, and falls back to Floating UI when unsupported.
 *
 * Usage:
 * - Attach `triggerAttachment` to the trigger and `targetAttachment` to the
 *   target to position.
 * - Apply the style returned by `targetStyle()` to the target.
 * - Control activation with `getActive()`, the placement with `getPosition()`
 *   and, optionally, the fallback behavior with `getTryFallbacks()`.
 *
 * @param getPosition - Returns the desired position-area value.
 * @param getActive - Returns whether positioning should be active.
 * @param getTryFallbacks - Optionally returns a position-try-fallbacks value.
 * @returns Attachments for the trigger and target, and the target style getter.
 */
export function usePositionArea(
  getPosition: () => PositionArea,
  getActive: () => boolean,
  getTryFallbacks?: () => PositionTryFallbacks | undefined,
) {
  const isMounted = useIsMounted();
  let targetNode = $state<HTMLElement>();
  // Anchor positioning misplaces a top-layer target whose direction differs from the page's.
  const hasForeignDirection = $derived.by(() => {
    getActive();
    if (!targetNode) return false;
    return (
      getComputedStyle(targetNode).direction !==
      getComputedStyle(targetNode.ownerDocument.documentElement).direction
    );
  });
  const needsFallback = $derived.by(() => {
    if (!isMounted.value) return false;

    const position = getPosition();
    const tryFallback = getTryFallbacks?.();

    return (
      !CSS.supports("position-area", position) ||
      hasForeignDirection ||
      // Some browsers report support for `inline-start` and `inline-end` but
      // position the element incorrectly, so these always use the fallback.
      position.startsWith("inline") ||
      (tryFallback !== undefined &&
        !CSS.supports("position-try-fallbacks", tryFallback))
    );
  });

  const isFloatingUiActive = $derived(needsFallback && getActive());
  const floatingUIConfig = $derived.by(() => {
    const position = getPosition();
    const tryFallback = getTryFallbacks?.();

    if (!tryFallback) {
      return {
        placement: positionAreaFallbackMap[position],
      };
    }

    const crossAxis =
      (position.startsWith("block") && tryFallback.includes("flip-inline")) ||
      (position.startsWith("inline") && tryFallback.includes("flip-block"));

    return {
      placement: positionAreaFallbackMap[position],
      middleware: [
        // Close to, but not exactly, the native position-try behavior.
        flip({
          mainAxis:
            (position.startsWith("block") &&
              tryFallback.includes("flip-block")) ||
            (position.startsWith("inline") &&
              tryFallback.includes("flip-inline")),
          crossAxis,
          flipAlignment: crossAxis,
        }),
      ],
    };
  });

  let fallbackPosition = $state({ x: 0, y: 0 });

  const { triggerAttachment, targetAttachment: floatingTargetAttachment } =
    useFloatingUI(
      () => isFloatingUiActive,
      () => floatingUIConfig,
      ({ x, y }) => {
        fallbackPosition = { x, y };
      },
    );

  const targetAttachment: Attachment<HTMLElement> = (node) => {
    targetNode = node;
    const cleanup = floatingTargetAttachment(node);
    return () => {
      cleanup?.();
      targetNode = undefined;
    };
  };

  const targetStyle = $derived.by(() => {
    if (needsFallback) {
      return `position: absolute; left: ${fallbackPosition.x}px; top: ${fallbackPosition.y}px;`;
    }
    const tryFallback = getTryFallbacks?.();
    return `position-area: ${getPosition()};${tryFallback ? ` position-try-fallbacks: ${tryFallback};` : ""}`;
  });

  return {
    triggerAttachment,
    targetAttachment,
    targetStyle: () => targetStyle,
  };
}

/**
 * Computes and updates the position of a floating target relative to a trigger
 * with Floating UI's `autoUpdate` and `computePosition`.
 *
 * @param getActive - Returns whether positioning should be active.
 * @param getOptions - Supplies options for `computePosition`.
 * @param callback - Invoked with the latest computed position.
 * @returns Attachments for the trigger and target.
 */
export function useFloatingUI(
  getActive: () => boolean,
  getOptions: () => Partial<ComputePositionConfig> | undefined,
  callback: (value: ComputePositionReturn) => void,
) {
  let triggerRef = $state<HTMLElement>();
  let targetRef = $state<HTMLElement>();

  const triggerAttachment: Attachment<HTMLElement> = (node) => {
    triggerRef = node;
    return () => (triggerRef = undefined);
  };

  const targetAttachment: Attachment<HTMLElement> = (node) => {
    targetRef = node;
    return () => (targetRef = undefined);
  };

  $effect(() => {
    if (!getActive()) return;
    if (!triggerRef || !targetRef) return;
    const options = getOptions();

    const cleanup = autoUpdate(triggerRef, targetRef, () => {
      if (!triggerRef || !targetRef) return;
      computePosition(triggerRef, targetRef, options)
        .then(callback)
        .catch(() => {
          // Avoid unhandled rejections when the elements detach mid-update.
        });
    });

    return () => {
      cleanup();
    };
  });

  return {
    triggerAttachment,
    targetAttachment,
  };
}
