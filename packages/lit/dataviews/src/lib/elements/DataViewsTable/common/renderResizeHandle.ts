import type { ColumnHeading } from "@canonical/dataviews-core/bindings";
import {
  assertInvariant,
  readSizingBounds,
} from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import composeMessage from "../../../common/templates/composeMessage.js";
import type { HeadedColumn, TableView } from "./types.js";

const componentCssClassName = "ds data-table-resize-handle";

/**
 * The handle on a column's trailing edge: a separator with a value, which
 * takes its name from the heading it sits in. A drag moves the edge; a click
 * starts placing, where the next press in the header row decides the width;
 * the arrow keys nudge it. Drawn only once scripts run and while widths may
 * change, so nothing is offered that does not work.
 *
 * @param view - What the table is drawn from.
 * @param heading - The column's heading.
 * @param position - The column's place among the shown ones.
 * @param labelId - The id of what names the heading.
 * @returns The handle.
 */
export default function renderResizeHandle(
  view: TableView,
  { column }: ColumnHeading<HeadedColumn>,
  position: number,
  labelId: string,
): TemplateResult {
  const { messages, announcer } = view.scope;
  const { geometry } = view.controls.state.get();
  const bounds = readSizingBounds(
    assertInvariant(
      geometry.layout.get().declared[column.id],
      "the layout declares every column drawn",
    ),
  );
  // Before the table is measured the width is the least the column takes.
  const width = view.widths.at(position) ?? bounds.min;
  const describePlacement = () =>
    composeMessage((place) =>
      messages.columnEndPlacement(place(column.header)),
    );
  const resize = view.resizes.read(column.id, {
    interaction: geometry.interaction,
    width,
    bounds,
    onPlacing: () => announcer.announce(describePlacement()),
  });
  const placing = resize.state.get() === "placing";
  const hintId = `${labelId}-hint`;
  return html`<div
    class=${componentCssClassName}
    data-mode=${placing ? "placing" : nothing}
  ><div
      role="separator"
      class="strip"
      tabindex="0"
      aria-orientation="vertical"
      aria-labelledby=${labelId}
      aria-describedby=${placing ? hintId : nothing}
      aria-valuenow=${Math.round(width)}
      aria-valuemin=${bounds.min}
      aria-valuemax=${Number.isFinite(bounds.max) ? bounds.max : nothing}
      aria-valuetext=${messages.columnWidth(Math.round(width))}
      @pointerdown=${(event: PointerEvent) => {
        if (event.isPrimary && event.button === 0) {
          resize.pointerDown(event.clientX);
        }
      }}
      @keydown=${(event: KeyboardEvent) => {
        if (resize.press(event)) {
          event.preventDefault();
        }
      }}
    ></div>${
      placing
        ? html`<span id=${hintId} class="resize-hint"
            >${describePlacement()}</span
          >`
        : nothing
    }</div>`;
}
