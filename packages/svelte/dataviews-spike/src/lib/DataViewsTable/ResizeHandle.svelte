<script lang="ts">
  import {
    assertInvariant,
    createColumnResize,
    type GridInteraction,
    readKeyPress,
    type SizingBounds,
  } from "@canonical/dataviews-core/bindings";
  import { getRoot } from "../DataViews/context.js";
  import readChannel from "../reactivity/readChannel.js";
  import type { HeadedColumn } from "./types.js";

  let {
    column,
    interaction,
    width,
    bounds,
    labelledby,
  }: {
    column: HeadedColumn;
    interaction: GridInteraction;
    width: number;
    bounds: SizingBounds;
    labelledby: string;
  } = $props();

  const uid = $props.id();
  const root = getRoot();
  let strip: HTMLElement;
  const readCell = (): HTMLElement =>
    assertInvariant(strip.closest("th"), "a handle inside its heading");
  const hint = $derived(root.messages.columnEndPlacement(column.header));
  const resize = $derived(
    createColumnResize({
      column: column.id,
      interaction,
      read: () => ({
        width,
        bounds,
        direction:
          getComputedStyle(readCell()).direction === "rtl" ? "rtl" : "ltr",
      }),
      requestFrame: (run) => {
        const frame = requestAnimationFrame(run);
        return () => cancelAnimationFrame(frame);
      },
      onPlacing: () => root.announcer.announce(hint),
    }),
  );
  // Gives up a gesture as the handle goes, or as another one replaces it.
  $effect(() => resize.cancel);
  const mode = $derived(readChannel(resize.state));

  const isPrimary = (event: PointerEvent): boolean =>
    event.isPrimary && event.button === 0;

  /** The next press while placing: in the heading row it sets the edge. */
  const placeEdge = (event: PointerEvent): void => {
    const pressed = event.target as Node;
    if (!isPrimary(event) || strip.contains(pressed)) return;
    const cell = readCell();
    if (!cell.closest("tr")?.contains(pressed)) {
      resize.place(null);
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    // The click that ends this press does nothing else.
    window.addEventListener(
      "click",
      (click) => {
        click.preventDefault();
        click.stopPropagation();
      },
      { capture: true, once: true },
    );
    const { left, right } = cell.getBoundingClientRect();
    resize.place(
      getComputedStyle(cell).direction === "rtl"
        ? right - event.clientX
        : event.clientX - left,
    );
  };
</script>

<!-- A drag follows the pointer anywhere in the window. -->
<svelte:window
  onpointermove={mode === "dragging"
    ? ({ clientX }) => resize.pointerMove(clientX)
    : undefined}
  onpointerup={mode === "dragging"
    ? ({ clientX }) => resize.pointerUp(clientX)
    : undefined}
  onpointercancel={mode === "dragging" ? resize.cancel : undefined}
  onpointerdowncapture={mode === "placing" ? placeEdge : undefined}
/>

<div
  class="ds data-table-resize-handle"
  data-mode={mode === "placing" ? mode : undefined}
>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div
    bind:this={strip}
    role="separator"
    class="strip"
    tabindex="0"
    aria-orientation="vertical"
    aria-labelledby={labelledby}
    aria-describedby={mode === "placing" ? uid : undefined}
    aria-valuenow={Math.round(width)}
    aria-valuemin={bounds.min}
    aria-valuemax={Number.isFinite(bounds.max) ? bounds.max : undefined}
    aria-valuetext={root.messages.columnWidth(Math.round(width))}
    onpointerdown={(event) => {
      if (isPrimary(event)) resize.pointerDown(event.clientX);
    }}
    onkeydown={(event) => {
      if (resize.press(readKeyPress(event, null))) event.preventDefault();
    }}
    onblur={() => {
      if (mode === "placing" && document.hasFocus()) resize.cancel();
    }}
  ></div>
  {#if mode === "placing"}<span id={uid} class="resize-hint">{hint}</span>{/if}
</div>
