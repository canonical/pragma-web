<script lang="ts">
  import {
    assertInvariant,
    createColumnResize,
    type GridInteraction,
    type SizingBounds,
  } from "@canonical/dataviews-core/bindings";
  import { untrack } from "svelte";
  import { readChannel } from "../../../../reactivity/index.js";
  import tableContext from "../tableContext.js";

  const {
    interaction,
    columnId,
    name,
    width,
    bounds,
    labelledby,
  }: {
    /** The table's live widths, which the handle moves. */
    interaction: GridInteraction;
    columnId: string;
    /** The column's heading, for the hint while placing. */
    name: string;
    /** The column's width at rest, in pixels. */
    width: number;
    bounds: SizingBounds;
    /** The id of the heading's label, which names the handle. */
    labelledby: string;
  } = $props();

  const hintId = $props.id();
  const { scope } = tableContext[0]();
  let stripRef = $state<HTMLDivElement>();
  const readStrip = (): HTMLDivElement =>
    assertInvariant(stripRef, "a mounted resize handle");

  /** What ends the wait for a consumed press's click: whatever comes next. */
  const ENDS_OF_A_PRESS = ["pointerdown", "pointercancel", "keydown"] as const;

  /**
   * The header cell the handle sits in, whose direction and edges are the
   * column's; a handle with no cell around it is its own.
   */
  const findCell = (control: HTMLElement): HTMLElement =>
    control.closest("th") ?? control;

  /** Run something as the browser next draws; the answer calls it off. */
  const requestFrame = (run: () => void): (() => void) => {
    const frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  };

  /** Whether a press is the primary pointer's main button. */
  const isPrimaryPress = (event: PointerEvent): boolean =>
    event.isPrimary && event.button === 0;

  /**
   * Swallow the click that follows a press already consumed, so the control
   * under it, a sort button, is not activated by the same press. The next
   * press, a cancelled pointer or a key ends the wait.
   */
  const swallowNextClick = (): void => {
    const swallow = (event: MouseEvent): void => {
      event.preventDefault();
      event.stopPropagation();
      release();
    };
    const release = (): void => {
      window.removeEventListener("click", swallow, true);
      for (const type of ENDS_OF_A_PRESS) {
        window.removeEventListener(type, release, true);
      }
    };
    window.addEventListener("click", swallow, true);
    for (const type of ENDS_OF_A_PRESS) {
      window.addEventListener(type, release, true);
    }
  };

  /**
   * Whether a press lands in the header row, or level with it inside the same
   * table: past the row's end, where a column may be widened into the space
   * the table leaves.
   */
  const isInHeaderRow = (
    row: Element,
    pressed: Node,
    clientY: number,
  ): boolean => {
    if (row.contains(pressed)) return true;
    const table = row.closest("table");
    const band = row.getBoundingClientRect();
    return (
      table?.contains(pressed) === true &&
      clientY >= band.top &&
      clientY <= band.bottom
    );
  };

  /**
   * Scroll the table the handle sits in, and nothing above it, just far
   * enough that the handle is inside the table's visible width: a reader
   * must never lose the edge they are moving.
   */
  const reveal = (control: HTMLElement): void => {
    const table = control.closest("table");
    if (table === null) return;
    const edge = control.getBoundingClientRect();
    const start = table.getBoundingClientRect().left + table.clientLeft;
    const end = start + table.clientWidth;
    if (edge.right > end) table.scrollLeft += edge.right - end;
    else if (edge.left < start) table.scrollLeft -= start - edge.left;
  };

  const describePlacement = (): string =>
    scope.messages.columnEndPlacement(name);

  // One for each column and each table's widths. What it reads is read as
  // each gesture needs it, so the width and the bounds are always those drawn.
  const resize = $derived.by(() => {
    const column = columnId;
    const moved = interaction;
    return untrack(() =>
      createColumnResize({
        column,
        interaction: moved,
        read: () => ({
          width,
          bounds,
          direction:
            getComputedStyle(findCell(readStrip())).direction === "rtl"
              ? "rtl"
              : "ltr",
        }),
        onPlacing: () => scope.announcer.announce(describePlacement()),
        requestFrame,
      }),
    );
  });
  const mode = $derived(readChannel(resize.state));
  const placing = $derived(mode === "placing");

  // Calls off a gesture under way as the handle leaves, or as another
  // column's takes its place: nothing may go on moving an edge that is gone.
  $effect(() => resize.cancel);

  /**
   * Whether this edge moved, until the drawing that shows the move has
   * brought it into view. A drag under way keeps it set.
   */
  let hasMoved = false;
  // Notes each move of this column's edge as the core publishes it, drawn or
  // not, while the handle is mounted: a move and its end can be one drawing.
  $effect(() => {
    const { state } = interaction;
    const column = columnId;
    return state.subscribe(() => {
      const moved = state.get();
      hasMoved ||= moved.status === "resizing" && moved.columnId === column;
    });
  });
  // Brings the edge back into view after each drawing in which it moved:
  // widening a column past the table pushes its own edge out of sight, and a
  // reader must never lose the edge they are moving.
  $effect(() => {
    readChannel(interaction.state);
    void width;
    if (!hasMoved) return;
    hasMoved = untrack(() => mode) === "dragging";
    reveal(readStrip());
  });

  // Follows the pointer anywhere in the window while a drag is under way, and
  // only then: the core is told of every move, and of the release.
  $effect(() => {
    if (mode !== "dragging") return;
    const { pointerMove, pointerUp, cancel } = resize;
    const drag = new AbortController();
    const options = { signal: drag.signal };
    window.addEventListener(
      "pointermove",
      ({ clientX }) => pointerMove(clientX),
      options,
    );
    window.addEventListener(
      "pointerup",
      ({ clientX }) => pointerUp(clientX),
      options,
    );
    window.addEventListener("pointercancel", cancel, options);
    return () => drag.abort();
  });

  // While placing, and only then, the next primary press anywhere decides.
  // In the header row, or level with it past the row's end, it moves the edge
  // there and is kept from the page; anywhere else it ends placing and does
  // its own job. Escape and focus leaving the header cell end placing too.
  $effect(() => {
    if (mode !== "placing") return;
    const { place, cancel } = resize;
    const control = readStrip();
    const cell = findCell(control);
    const row = cell.closest("tr");
    const placement = new AbortController();
    const { signal } = placement;
    const handlePress = (event: PointerEvent): void => {
      const pressed = event.target;
      if (
        !isPrimaryPress(event) ||
        (pressed instanceof Node && control.contains(pressed))
      ) {
        return;
      }
      if (
        row === null ||
        !(pressed instanceof Node) ||
        !isInHeaderRow(row, pressed, event.clientY)
      ) {
        place(null);
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      swallowNextClick();
      const { left, right } = cell.getBoundingClientRect();
      const isRightToLeft = getComputedStyle(cell).direction === "rtl";
      place(isRightToLeft ? right - event.clientX : event.clientX - left);
    };
    const handleKeydown = ({ key, target }: KeyboardEvent): void => {
      if (key === "Escape" && target instanceof Node && cell.contains(target)) {
        cancel();
      }
    };
    // The window losing focus is not the reader leaving the column.
    const handleFocusOut = ({ relatedTarget }: FocusEvent): void => {
      if (
        cell.ownerDocument.hasFocus() &&
        !(relatedTarget instanceof Node && cell.contains(relatedTarget))
      ) {
        cancel();
      }
    };
    window.addEventListener("pointerdown", handlePress, {
      capture: true,
      signal,
    });
    window.addEventListener("keydown", handleKeydown, {
      capture: true,
      signal,
    });
    cell.addEventListener("focusout", handleFocusOut, { signal });
    return () => placement.abort();
  });
</script>

<div class="ds data-table-resize-handle" data-mode={placing ? "placing" : undefined}>
  <!-- A separator with a value is the resizer's role, which a rule element, the semantic separator, cannot carry with focus and keys. It takes its name from the heading it sits beside. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div bind:this={stripRef} role="separator" class="strip" tabindex="0" aria-orientation="vertical" aria-labelledby={labelledby} aria-describedby={placing ? hintId : undefined} aria-valuenow={Math.round(width)} aria-valuemin={bounds.min} aria-valuemax={Number.isFinite(bounds.max) ? bounds.max : undefined} aria-valuetext={scope.messages.columnWidth(Math.round(width))} onpointerdown={(event) => { if (isPrimaryPress(event)) resize.pointerDown(event.clientX); }} onkeydown={(event) => { if (resize.press(event)) event.preventDefault(); }}></div>
  {#if placing}<span id={hintId} class="resize-hint">{describePlacement()}</span>{/if}
</div>

<!-- @component
One column's resize handle. A drag, a press then a press, and the arrow keys
resize the column within its declared bounds, in its text direction.

@implements ds:apps.subcomponent.data_table-resize_handle
-->
