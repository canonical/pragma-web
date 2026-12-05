import type { GoldenCase } from "./types.js";

/** The message text of every case. */
export const goldenMessage = "Tooltip message";

/** The icon markup of the cases that carry one. */
export const goldenIcon = '<svg class="glyph"></svg>';

/** The tooltip target markup of the engine cases. */
export const goldenTarget = '<button type="button">Target</button>';

export const goldenCases: Record<string, GoldenCase> = {
  "tooltip-closed": { component: "Tooltip", props: {} },
  "tooltip-open": { component: "Tooltip", props: { isOpen: true } },
  "tooltip-icon": {
    component: "Tooltip",
    props: { isOpen: true, className: "top" },
    icon: true,
  },
  "tooltip-attributes": {
    component: "Tooltip",
    props: {
      isOpen: true,
      className: "bottom extra",
      id: "message",
      zIndex: 3,
      style: { color: "red" },
    },
  },
  "engine-default": { component: "TooltipEngine", props: {} },
  "engine-open": { component: "TooltipEngine", props: { open: true } },
  "engine-placement": {
    component: "TooltipEngine",
    props: {
      preferredDirections: ["inline-end", "block-end"],
      distance: "8px",
      gutter: "12px",
      maxWidth: "200px",
      messageElementStyle: { color: "red" },
    },
  },
  "engine-attributes": {
    component: "TooltipEngine",
    props: {
      className: "area",
      style: { color: "red" },
      targetElementId: "target",
      targetElementClassName: "extra",
      targetElementStyle: { display: "block" },
      messageElementClassName: "message",
    },
    icon: true,
  },
};
