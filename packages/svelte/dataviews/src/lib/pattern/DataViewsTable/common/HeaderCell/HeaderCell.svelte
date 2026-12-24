<script lang="ts">
  import type {
    ColumnChange,
    ColumnHeading,
    GridInteraction,
    SizingBounds,
    SortChange,
    SortPlace,
  } from "@canonical/dataviews-core/bindings";
  import { Icon } from "../../../../common/Icon/index.js";
  import { HeaderMenu } from "../HeaderMenu/index.js";
  import { ResizeHandle } from "../ResizeHandle/index.js";
  import tableContext from "../tableContext.js";
  import type { HeadedColumn } from "../types.js";

  const {
    heading,
    precedence,
    primary,
    destination,
    reason,
    onsort,
    onclearrefusal,
    columnsReason,
    onchangecolumn,
    interaction,
    bounds,
    width,
  }: {
    heading: ColumnHeading<HeadedColumn>;
    /** Where the column's field stands in the ordering in force, or null. */
    precedence: SortPlace | null;
    /** Whether this heading states the ordering to assistive technology. */
    primary: boolean;
    /** Where activating the heading leads before scripts run, or null. */
    destination: string | null;
    /** Why the last change of this column's ordering did nothing, or null. */
    reason: string | null;
    onsort: (change: SortChange) => void;
    onclearrefusal: () => void;
    /** Why no column can change yet, or null. */
    columnsReason: string | null;
    onchangecolumn: (change: ColumnChange) => void;
    interaction: GridInteraction;
    bounds: SizingBounds;
    /** The column's width at rest, in pixels. */
    width: number;
  } = $props();

  const labelId = $props.id();
  const descriptionId = `${labelId}-sort`;
  const scopeId = `${labelId}-scope`;
  const { scope, readContent } = tableContext[0]();
  const { column, field, sortable, resizable, appliesTo, menu } =
    $derived(heading);
  const content = $derived(readContent(column.id)?.header);
  let cellRef = $state<HTMLTableCellElement>();
  /**
   * Whether Shift was held when a key began activating the button: a click a
   * key produces carries `detail` 0, and not every browser copies the
   * modifier onto it.
   */
  let shiftedKey = false;

  // While columns are held no width can change, so the handle waits.
  const held = $derived(columnsReason !== null);
  // The reason's element is drawn only on a sortable heading once scripts run.
  const drawsReason = $derived(sortable && scope.scripted);
  const interactive = $derived(
    sortable && (scope.scripted || destination !== null),
  );
  const describedBy = $derived(
    [
      precedence === null ? null : descriptionId,
      appliesTo === null ? null : scopeId,
    ]
      .filter(Boolean)
      .join(" ") || undefined,
  );

  /** Whether a popover can be shown and anchored below its cell. */
  const canAnchorPopover = (node: HTMLElement): boolean =>
    typeof node.showPopover === "function" &&
    typeof globalThis.CSS?.supports === "function" &&
    CSS.supports("position-area", "block-end center");

  /**
   * Show the reason below the cell while it stands, where anchoring works;
   * elsewhere the stylesheet draws it in the cell.
   */
  const showWhileStanding = (node: HTMLSpanElement): void => {
    const standing = reason !== null && reason !== "";
    if (!canAnchorPopover(node)) return;
    const shown = node.matches(":popover-open");
    if (standing && !shown) {
      // The cell the reason hangs under, which the platform's own types do
      // not take yet.
      (node.showPopover as (options: { source: HTMLElement }) => void)({
        source: cellRef as HTMLElement,
      });
    } else if (!standing && shown) {
      node.hidePopover();
    }
  };

  const handleCellFocusOut = (
    event: FocusEvent & { currentTarget: HTMLTableCellElement },
  ): void => {
    // The window losing focus is not the reader leaving the column: they come
    // back to the same control, and the reason with it.
    if (!event.currentTarget.ownerDocument.hasFocus()) return;
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      onclearrefusal();
    }
  };

  const handleSortClick = (event: MouseEvent): void => {
    const additive = event.shiftKey || (event.detail === 0 && shiftedKey);
    shiftedKey = false;
    onsort({ kind: "cycle", column: column.id, field, additive });
  };
</script>

{#snippet label()}<span class="label">{#if content}{@render content({ columnId: column.id, text: column.header })}{:else}{column.header}{/if}</span>{/snippet}
{#snippet indicator()}{#if precedence !== null}<Icon icon={precedence.direction === "asc" ? "chevron-up" : "chevron-down"} />{#if precedence.count > 1}<span class="precedence" aria-hidden="true">{precedence.position}</span>{/if}{/if}{/snippet}

<!-- Named by its label alone: a reader hears a column's name on every cell, and the menu's button, the handle and a refusal's reason would otherwise be read into it each time. A heading with no control of its own is described itself. -->
<th bind:this={cellRef} scope="col" data-control="heading:{column.id}" class="ds data-table-header-cell" aria-labelledby={labelId} aria-sort={primary && precedence !== null ? (precedence.direction === "asc" ? "ascending" : "descending") : undefined} aria-describedby={interactive ? undefined : describedBy} onfocusout={handleCellFocusOut}>{#if sortable && scope.scripted}<button type="button" id={labelId} class="sort" aria-describedby={describedBy} onkeydown={(event) => { if (event.key === "Enter" || event.key === " ") shiftedKey = event.shiftKey; }} onkeyup={(event) => { if (event.key === "Enter") shiftedKey = false; }} onblur={() => { shiftedKey = false; }} onclick={handleSortClick}>{@render label()}{@render indicator()}</button>{:else if sortable && destination !== null}<a href={destination} id={labelId} class="sort" aria-describedby={describedBy}>{@render label()}{@render indicator()}</a>{:else}<span id={labelId} class="label">{#if content}{@render content({ columnId: column.id, text: column.header })}{:else}{column.header}{/if}</span>{@render indicator()}{/if}{#if precedence !== null}<span id={descriptionId} hidden>{scope.messages.sortPrecedence({ direction: precedence.direction, position: precedence.position, total: precedence.count })}</span>{/if}{#if appliesTo !== null}<span id={scopeId} hidden>{appliesTo}</span>{/if}{#if drawsReason}<span class="sort-reason" popover="manual" {@attach showWhileStanding}>{reason}</span>{/if}{#if scope.scripted && menu !== null}<HeaderMenu columnId={column.id} header={column.header} {content} {menu} {columnsReason} {onsort} {onchangecolumn} />{/if}{#if resizable && (!scope.scripted || held)}<span class="handle-slot" aria-hidden="true"></span>{/if}{#if resizable && scope.scripted && !held}<ResizeHandle {interaction} columnId={column.id} name={column.header} {width} {bounds} labelledby={labelId} />{/if}</th>

<!-- @component
One column's heading: its name, its place in the ordering, and the controls
that sort the column, change it from its menu and move its edge. Before
scripts run a sortable heading is a link where the address can say the
ordering, and plain otherwise.

@implements ds:apps.subcomponent.data_table-header_cell
-->
