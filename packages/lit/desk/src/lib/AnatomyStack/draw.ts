// Which anatomy style keys the drawing shows, and how. Only the general layout
// is drawn: how a part arranges its children and how it sits among its
// siblings. Colours, borders, type, paddings, sizes and states are left out.

const TOKEN =
  /^(color|dimension|spacing|typography|surface|modifier|number)\.[\w.-]+$/;

/** A token becomes its CSS variable, a list becomes a fallback chain, and anything that could load or escape is dropped. */
export function css(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    let chain: string | undefined;
    for (const item of [...value].reverse()) {
      const text = String(item);
      if (TOKEN.test(text))
        chain = `var(--${text.replaceAll(".", "-")}${chain ? ", " + chain : ""})`;
      else chain = css(item);
    }
    return chain;
  }
  const text = String(value).trim();
  if (TOKEN.test(text)) return `var(--${text.replaceAll(".", "-")})`;
  if (text === "fill") return "100%";
  return /[;{}\\]|url\(|^$/i.test(text) ? undefined : text;
}

type Rule = (value: string, raw: unknown) => Record<string, string>;
const to =
  (property: string, floor?: string): Rule =>
  (value) => ({ [property]: floor ? `max(${value}, ${floor})` : value });

/** How a part sits among its siblings. */
export const own: Record<string, Rule> = {
  "layout.flex.grow": to("flex-grow"),
  "layout.flex.shrink": to("flex-shrink"),
  "layout.flex.basis": to("flex-basis"),
  "layout.grid.column": to("grid-column"),
  "layout.alignSelf": to("align-self"),
  "size.width": (value): Record<string, string> =>
    value === "100%" ? { "inline-size": "100%" } : {},
};

/** Declarations for the box that lays out the part's children. */
export const inner: Record<string, Rule> = {
  // A real flex or grid container stretches its children, and a column's
  // children keep their own height. A row's children still share the width.
  "layout.type": (value): Record<string, string> =>
    /grid/.test(value)
      ? { display: "grid", "align-items": "stretch" }
      : /flex/.test(value)
        ? { display: "flex", "flex-wrap": "nowrap", "align-items": "stretch" }
        : value === "block"
          ? {
              display: "flex",
              "flex-direction": "column",
              "align-items": "stretch",
              "--grow": "0",
            }
          : {},
  "layout.direction": (value) => ({
    "flex-direction": value,
    ...(value.startsWith("column") ? { "--grow": "0" } : {}),
  }),
  "layout.align": to("align-items"),
  "layout.justify": to("justify-content"),
  "layout.wrap": to("flex-wrap"),
  "layout.grid.columns": to("grid-template-columns"),
  "layout.grid.autoFlow": to("grid-auto-flow"),
  "spacing.gap": to("gap", "0.25rem"),
  "spacing.gap.block": to("row-gap", "0.25rem"),
  "spacing.gap.inline": to("column-gap", "0.25rem"),
};

export function declarations(
  styles: Record<string, unknown>,
  rules: Record<string, Rule>,
) {
  const result: Record<string, string> = {};
  for (const [key, raw] of Object.entries(styles)) {
    const value = rules[key] && css(raw);
    if (value) Object.assign(result, rules[key](value, raw));
  }
  return result;
}

/** A part whose layout type is inline sits in a line of text and hugs its content. */
export const inline = (styles: Record<string, unknown>) =>
  /^inline/.test(String(styles["layout.type"] ?? ""));

/** How many tracks a stated track list has, or the word it uses in place of a count. */
function tracks(list: string) {
  const repeat = list.match(/^repeat\(\s*([\w-]+)\s*,/);
  if (repeat) return /^\d+$/.test(repeat[1]) ? Number(repeat[1]) : repeat[1];
  let depth = 0;
  let count = 0;
  let inside = false;
  for (const character of list) {
    if (character === "(") depth++;
    if (character === ")") depth--;
    const space = depth === 0 && /\s/.test(character);
    if (!space && !inside) count++;
    inside = !space;
  }
  return count;
}

/** A few words for the layout a part gives its children, or "" when it states none. Only what the anatomy states: no widths are claimed. */
export function layout(styles: Record<string, unknown>) {
  const type = String(styles["layout.type"] ?? "");
  if (/grid/.test(type)) {
    const columns = String(styles["layout.grid.columns"] ?? "").trim();
    if (columns === "subgrid") return "subgrid";
    const count = columns ? tracks(columns) : "";
    return (
      "grid" +
      (count === "" ? "" : ` · ${count} ${count === 1 ? "col" : "cols"}`) +
      (styles["layout.grid.rows"] === "subgrid" ? " · subgrid rows" : "")
    );
  }
  if (/flex/.test(type))
    return String(styles["layout.direction"] ?? "row").startsWith("column")
      ? "flex ↓"
      : "flex →";
  return "";
}
