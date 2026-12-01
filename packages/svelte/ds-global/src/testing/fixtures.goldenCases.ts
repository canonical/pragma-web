/**
 * Component states whose server-rendered markup is compared between the React
 * and Svelte packages. Props use the React spelling (`className`, style
 * objects); the parity test maps them to the Svelte spelling. The content is
 * fixed for every case: the message text, an optional `<svg class="glyph">`
 * icon, and a `<button type="button">Target</button>` tooltip target.
 */
export type GoldenCase = {
  component: "Tooltip" | "TooltipEngine";
  props: Record<string, unknown>;
  icon?: boolean;
};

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
