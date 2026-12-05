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
