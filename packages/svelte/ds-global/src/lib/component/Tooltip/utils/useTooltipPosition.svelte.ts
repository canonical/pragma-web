import {
  type ComputePositionConfig,
  flip,
  offset,
  type Placement,
} from "@floating-ui/dom";
import { useFloatingUI } from "../../../hooks/index.js";
import type {
  TooltipPreferredDirection,
  TooltipWritingDirection,
} from "../types.js";

/**
 * Compute reactive tooltip positioning using Floating UI, with optional automatic fitting into the viewport.
 *
 * @param getActive - Getter indicating if the tooltip should currently be positioned.
 * @param getTrigger - Getter returning the trigger element.
 * @param getTarget - Getter returning the tooltip element.
 * @param getPreferredDirections - Getter returning the preferred logical directions.
 * @param getAutoFit - Getter selecting automatic fallbacks instead of the remaining preferred directions.
 * @param getDistanceToTrigger - Getter returning pixel offset distance between trigger element and tooltip.
 * @param getGutter - Getter returning the collision padding as pixel shorthand.
 * @returns
 *  - tooltipPosition - Reactive style object containing the current position of the tooltip.
 *  - getTooltipPlacement - Getter for the current placement of the tooltip (after any auto-adjustment).
 */
export function useTooltipPosition(
  getActive: () => boolean,
  getTrigger: () => HTMLElement | undefined,
  getTarget: () => HTMLElement | undefined,
  getPreferredDirections: () => readonly TooltipPreferredDirection[],
  getAutoFit: () => boolean,
  getDistanceToTrigger: () => number,
  getGutter: () => string,
  getDirection: () => TooltipWritingDirection | undefined,
) {
  const tooltipPosition = $state({ top: "auto", left: "auto" });
  let documentDirection = $state<TooltipWritingDirection>("ltr");
  const writingDirection = $derived(getDirection() ?? documentDirection);

  // Sync documentDirection with the direction attribute of the document element each time it changes
  $effect(() => {
    if (getDirection()) return;

    documentDirection = document.documentElement.dir === "rtl" ? "rtl" : "ltr";

    const observer = new MutationObserver(() => {
      documentDirection =
        document.documentElement.dir === "rtl" ? "rtl" : "ltr";
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["dir"],
    });
    return () => observer.disconnect();
  });

  let tooltipPlacement = $derived.by<Placement>(() => {
    const first = getPreferredDirections().at(0);
    if (!first) throw new Error("Preferred directions must not be empty.");

    return resolvePlacement(first, writingDirection);
  });

  const floatingUiConfig = $derived.by<Partial<ComputePositionConfig>>(() => {
    const [placement, ...userFallbacks] = getPreferredDirections().map(
      (preferredDirection) =>
        resolvePlacement(preferredDirection, writingDirection),
    );

    const gutterValues = getGutter()
      .split(" ")
      .map((val) => Number.parseInt(val, 10));

    const padding = {
      top: gutterValues[0] || 0,
      right: gutterValues[1] || gutterValues[0] || 0,
      bottom: gutterValues[2] || gutterValues[0] || 0,
      left: gutterValues[3] || gutterValues[1] || gutterValues[0] || 0,
    };

    return {
      placement,
      middleware: [
        offset(getDistanceToTrigger()),
        flip(
          getAutoFit()
            ? { padding, fallbackAxisSideDirection: "start" }
            : {
                padding,
                fallbackPlacements: userFallbacks,
              },
        ),
      ],
    };
  });
  useFloatingUI(
    getActive,
    getTrigger,
    getTarget,
    () => floatingUiConfig,
    ({ x, y, placement }) => {
      tooltipPosition.top = `${y}px`;
      tooltipPosition.left = `${x}px`;
      tooltipPlacement = placement;
    },
  );

  return {
    tooltipPosition,
    getTooltipPlacement: () => tooltipPlacement,
  };
}

type PhysicalSide = "top" | "bottom" | "left" | "right";
type PhysicalAlign = "start" | "center" | "end";

function resolvePlacement(
  preferredDirection: TooltipPreferredDirection,
  writingDirection: TooltipWritingDirection,
): Placement {
  const placement =
    typeof preferredDirection === "string"
      ? { side: preferredDirection, align: "center" as const }
      : preferredDirection;

  let side: PhysicalSide;
  let isVerticalSide: boolean;
  switch (placement.side) {
    case "inline-start":
      side = writingDirection === "rtl" ? "right" : "left";
      isVerticalSide = false;
      break;
    case "inline-end":
      side = writingDirection === "rtl" ? "left" : "right";
      isVerticalSide = false;
      break;
    case "block-start":
      side = "top";
      isVerticalSide = true;
      break;
    case "block-end":
      side = "bottom";
      isVerticalSide = true;
      break;
    default:
      throw new Error(`Unsupported placement side: ${placement.side}`);
  }

  let align: PhysicalAlign = placement.align;
  if (writingDirection === "rtl" && isVerticalSide) {
    if (align === "start") align = "end";
    else if (align === "end") align = "start";
  }

  return align === "center" ? side : (`${side}-${align}` as Placement);
}
