import type { DataViewsMessages, Facet } from "@canonical/dataviews-core";
import type { ResolvedLabels } from "@canonical/dataviews-core/bindings";
import { html, nothing, svg, type TemplateResult } from "lit";
import listNiceTicks from "./listNiceTicks.js";
import spellCount from "./spellCount.js";

// The drawing's own units. It scales to the width it is given, text
// included: a prototype's geometry, not a layout.
const WIDTH = 480;
const LABEL_WIDTH = 136;
const VALUE_WIDTH = 80;
const BAND = 28;
const BAR = 16;
const AXIS = 24;
const RADIUS = 4;
const TICKS = 4;
// The size the drawing's text is set in, and about how wide one character
// of it is: a guess from the count of characters, since nothing here lays
// text out.
const TEXT_SIZE = 12;
const CHARACTER_WIDTH = TEXT_SIZE * 0.6;

/** A coordinate as the drawing writes it: rounded, with no float tail. */
const place = (value: number): number => Number(value.toFixed(2));

/** A bar growing from the baseline, its data end rounded and its base square. */
const spellBarPath = (x0: number, x1: number, y: number): string => {
  if (x1 - x0 <= RADIUS) {
    return `M${x0} ${y}H${x1}V${y + BAR}H${x0}Z`;
  }
  return [
    `M${x0} ${y}`,
    `H${x1 - RADIUS}`,
    `Q${x1} ${y} ${x1} ${y + RADIUS}`,
    `V${y + BAR - RADIUS}`,
    `Q${x1} ${y + BAR} ${x1 - RADIUS} ${y + BAR}`,
    `H${x0}Z`,
  ].join("");
};

/**
 * One field's values as bars, each as long as the number of records that
 * hold it, on an axis of whole records, and the same numbers in a native
 * table, so nothing is carried by the drawing alone.
 *
 * @param props - The chart's `label`, which captions the table and names the
 * drawing; the `field` the values are of, which names each by its option
 * label; the `values` drawn, in the source's order and never empty; and
 * `hidden`, which keeps the drawing from assistive technology while it is
 * out of date.
 * @returns The drawing and its table.
 *
 * @experimental Private to the prototype chart, and may change with it.
 */
export default function renderBarDrawing({
  label,
  field,
  values,
  hidden,
  messages,
  names,
}: {
  readonly label: string;
  readonly field: string;
  readonly values: Extract<Facet, { kind: "values" }>["values"];
  readonly hidden: boolean;
  readonly messages: DataViewsMessages;
  readonly names: ResolvedLabels;
}): TemplateResult {
  // Records are counted in whole numbers, so the axis steps in them too.
  const axis = listNiceTicks(
    0,
    Math.max(
      TICKS,
      ...values.map(({ count }) =>
        count.kind === "unknown" ? 0 : count.value,
      ),
    ),
    TICKS,
  );
  const scale = (count: number): number =>
    place(
      LABEL_WIDTH + (count / axis.high) * (WIDTH - LABEL_WIDTH - VALUE_WIDTH),
    );
  // Each value as it is drawn: its name, its count, and where its bar ends.
  const bars = values.map((entry, position) => {
    const drawn = entry.count.kind === "unknown" ? null : entry.count.value;
    const end = scale(drawn ?? 0);
    const count = spellCount(entry.count, messages);
    return {
      name: names.readOptionLabel(field, entry.value),
      count,
      top: position * BAND + (BAND - BAR) / 2,
      end,
      filled: drawn !== null && drawn !== 0,
      // Anchored to the far edge where its count would not fit past the
      // bar's tip, so no count is drawn off the chart.
      overflows: count.length * CHARACTER_WIDTH > WIDTH - (end + 6),
    };
  });
  const floor = values.length * BAND;
  return html`<div class="drawing" aria-hidden=${hidden ? "true" : nothing}>
    <svg
      class="chart"
      role="img"
      aria-label=${messages.barChartSummary(label)}
      viewBox="0 0 ${WIDTH} ${floor + AXIS}"
      font-size=${TEXT_SIZE}
    >
      ${axis.ticks.map(
        (tick) =>
          svg`<g><line class="grid-line" x1=${scale(tick)} x2=${scale(tick)} y1="0" y2=${floor} /><text class="tick" x=${scale(tick)} y=${floor + AXIS / 2} text-anchor="middle" dominant-baseline="middle">${tick}</text></g>`,
      )}${bars.map(
        (bar) =>
          svg`<g><text class="label" x=${LABEL_WIDTH - 8} y=${bar.top + BAR / 2} text-anchor="end" dominant-baseline="middle">${bar.name}</text>${
            bar.filled
              ? svg`<path class="bar" d=${spellBarPath(LABEL_WIDTH, bar.end, bar.top)} />`
              : nothing
          }<text class="value" x=${bar.overflows ? WIDTH - 4 : bar.end + 6} y=${bar.top + BAR / 2} text-anchor=${bar.overflows ? "end" : "start"} dominant-baseline="middle">${bar.count}</text></g>`,
      )}
    </svg>
    <table class="data">
      <caption>${messages.chartTable(label)}</caption>
      <thead>
        <tr>
          <th scope="col">${messages.chartValue}</th>
          <th scope="col">${messages.chartCount}</th>
        </tr>
      </thead>
      <tbody>${bars.map(
        (bar) =>
          html`<tr><th scope="row">${bar.name}</th><td>${bar.count}</td></tr>`,
      )}</tbody>
    </table>
  </div>`;
}
