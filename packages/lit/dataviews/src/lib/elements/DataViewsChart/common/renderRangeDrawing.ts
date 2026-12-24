import type { DataViewsMessages } from "@canonical/dataviews-core";
import { html, nothing, svg, type TemplateResult } from "lit";
import listNiceTicks from "./listNiceTicks.js";

// The drawing's own units. It scales to the width it is given, text
// included: a prototype's geometry, not a layout.
const WIDTH = 480;
const HEIGHT = 72;
const INSET = 24;
const AXIS_Y = 44;
const BAND = 8;
const MARKER = 5;
const TICKS = 5;
/** How much room an end's label needs before it is anchored the other way. */
const LABEL_ROOM = 24;
const TEXT_SIZE = 12;

/** A coordinate as the drawing writes it: rounded, with no float tail. */
const place = (value: number): number => Number(value.toFixed(2));

/**
 * A range as a band on a labelled axis, its two ends marked and named, and
 * the same two values in a native table, so nothing is carried by the
 * drawing alone.
 *
 * @param props - The chart's `label`, which captions the table and names the
 * drawing; the least and greatest values any matching record holds, `min`
 * and `max`; the field's declared bounds, where the schema declares them;
 * and `hidden`, which keeps the drawing from assistive technology while it
 * is out of date.
 * @returns The drawing and its table.
 *
 * @experimental Private to the prototype chart, and may change with it.
 */
export default function renderRangeDrawing({
  label,
  min,
  max,
  lowerBound,
  upperBound,
  hidden,
  messages,
}: {
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly lowerBound: number | undefined;
  readonly upperBound: number | undefined;
  readonly hidden: boolean;
  readonly messages: DataViewsMessages;
}): TemplateResult {
  const axis = listNiceTicks(
    Math.min(lowerBound ?? min, min),
    Math.max(upperBound ?? max, max),
    TICKS,
  );
  const scale = (value: number): number =>
    place(
      INSET +
        ((value - axis.low) / (axis.high - axis.low)) * (WIDTH - INSET * 2),
    );
  // The two ends, each held inside the drawing: an end near the edge takes
  // the anchor that keeps its label on the axis.
  const ends = [
    { value: min, anchor: scale(min) < INSET + LABEL_ROOM ? "start" : "end" },
    {
      value: max,
      anchor: scale(max) > WIDTH - INSET - LABEL_ROOM ? "end" : "start",
    },
  ];
  return html`<div class="drawing" aria-hidden=${hidden ? "true" : nothing}>
    <svg
      class="chart"
      role="img"
      aria-label=${messages.rangeChartSummary({ label, min, max })}
      viewBox="0 0 ${WIDTH} ${HEIGHT}"
      font-size=${TEXT_SIZE}
    >
      <line class="axis" x1=${INSET} x2=${WIDTH - INSET} y1=${AXIS_Y} y2=${AXIS_Y} />
      ${axis.ticks.map(
        (tick) =>
          svg`<g><line class="axis" x1=${scale(tick)} x2=${scale(tick)} y1=${AXIS_Y} y2=${AXIS_Y + 4} /><text class="tick" x=${scale(tick)} y=${AXIS_Y + 16} text-anchor="middle" dominant-baseline="middle">${tick}</text></g>`,
      )}
      <rect
        class="band"
        x=${scale(min)}
        y=${AXIS_Y - BAND / 2}
        width=${place(scale(max) - scale(min))}
        height=${BAND}
      />
      ${ends.map(
        (end) =>
          svg`<g><circle class="marker" cx=${scale(end.value)} cy=${AXIS_Y} r=${MARKER} /><text class="value" x=${scale(end.value)} y=${AXIS_Y - 16} text-anchor=${end.anchor}>${end.value}</text></g>`,
      )}
    </svg>
    <table class="data">
      <caption>${messages.chartTable(label)}</caption>
      <tbody>
        <tr><th scope="row">${messages.chartLowest}</th><td>${min}</td></tr>
        <tr><th scope="row">${messages.chartHighest}</th><td>${max}</td></tr>
      </tbody>
    </table>
  </div>`;
}
