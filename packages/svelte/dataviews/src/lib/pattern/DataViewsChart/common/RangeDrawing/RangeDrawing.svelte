<script lang="ts">
  import type { DataViewsMessages } from "@canonical/dataviews-core";
  import listNiceTicks from "../listNiceTicks.js";

  const {
    label,
    min,
    max,
    lowerBound,
    upperBound,
    hidden,
    messages,
  }: {
    /** The chart's label, which captions the table and names the drawing. */
    label: string;
    /** The least value any matching record holds. */
    min: number;
    /** The greatest value any matching record holds. */
    max: number;
    /** The field's declared least value, where the schema declares one. */
    lowerBound: number | undefined;
    /** The field's declared greatest value, where the schema declares one. */
    upperBound: number | undefined;
    /** Keeps the drawing from assistive technology while it is out of date. */
    hidden: boolean;
    messages: DataViewsMessages;
  } = $props();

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

  const axis = $derived(
    listNiceTicks(
      Math.min(lowerBound ?? min, min),
      Math.max(upperBound ?? max, max),
      TICKS,
    ),
  );
  const scale = (value: number): number =>
    place(
      INSET +
        ((value - axis.low) / (axis.high - axis.low)) * (WIDTH - INSET * 2),
    );
  // The two ends, each held inside the drawing: an end near the edge takes
  // the anchor that keeps its label on the axis.
  const ends = $derived([
    {
      key: "lowest",
      value: min,
      anchor: scale(min) < INSET + LABEL_ROOM ? "start" : "end",
    },
    {
      key: "highest",
      value: max,
      anchor: scale(max) > WIDTH - INSET - LABEL_ROOM ? "end" : "start",
    },
  ]);
</script>

<div class="drawing" aria-hidden={hidden ? "true" : undefined}>
  <svg class="chart" role="img" aria-label={messages.rangeChartSummary({ label, min, max })} viewBox="0 0 {WIDTH} {HEIGHT}" font-size={TEXT_SIZE}>
    <line class="axis" x1={INSET} x2={WIDTH - INSET} y1={AXIS_Y} y2={AXIS_Y} />
    {#each axis.ticks as tick (tick)}<g><line class="axis" x1={scale(tick)} x2={scale(tick)} y1={AXIS_Y} y2={AXIS_Y + 4} /><text class="tick" x={scale(tick)} y={AXIS_Y + 16} text-anchor="middle" dominant-baseline="middle">{tick}</text></g>{/each}
    <rect class="band" x={scale(min)} y={AXIS_Y - BAND / 2} width={place(scale(max) - scale(min))} height={BAND} />
    {#each ends as end (end.key)}<g><circle class="marker" cx={scale(end.value)} cy={AXIS_Y} r={MARKER} /><text class="value" x={scale(end.value)} y={AXIS_Y - 16} text-anchor={end.anchor}>{end.value}</text></g>{/each}
  </svg>
  <table class="data">
    <caption>{messages.chartTable(label)}</caption>
    <tbody><tr><th scope="row">{messages.chartLowest}</th><td>{min}</td></tr><tr><th scope="row">{messages.chartHighest}</th><td>{max}</td></tr></tbody>
  </table>
</div>

<!-- @component
A range as a band on a labelled axis, its two ends marked and named, and the
same two values in a native table, so nothing is carried by the drawing
alone.

@experimental Private to the prototype chart, and may change with it.
-->
