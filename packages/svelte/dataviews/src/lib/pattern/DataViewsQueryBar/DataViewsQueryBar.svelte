<script lang="ts">
  import {
    createAnnouncer,
    createQueryBar,
    createQuickFilters,
    ENTRY_ID,
    hasDestinations,
    QUERY_KEYS,
    readKeyPress,
  } from "@canonical/dataviews-core/bindings";
  import { QueryInput } from "../../component/QueryInput/index.js";
  import { reportFocus, useFocusRequest } from "../../focus/index.js";
  import { QueryChips } from "../../group/QueryChips/index.js";
  import { useMachine } from "../../reactivity/index.js";
  import getRoot from "../../scope/getRoot.js";
  import type { DataViewsRoot } from "../../scope/types.js";
  import { FiltersDisclosure } from "./common/FiltersDisclosure/index.js";
  import followFieldOverflow from "./common/followFieldOverflow.js";
  import { MessageLine } from "./common/MessageLine/index.js";
  import { QueryBarChip } from "./common/QueryBarChip/index.js";
  import { QuickFilter } from "./common/QuickFilter/index.js";
  import { SearchForm } from "./common/SearchForm/index.js";
  import { Sheet } from "./common/Sheet/index.js";
  import { SummaryButton } from "./common/SummaryButton/index.js";
  import useLinkFocusHandoff from "./common/useLinkFocusHandoff.svelte.js";
  import useNarrowMode from "./common/useNarrowMode.svelte.js";
  import type { DataViewsQueryBarProps } from "./types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/styles.css";

  const {
    label,
    quickFilters,
    presets,
    class: className,
    onkeydown,
    onfocusout,
    ...rest
  }: DataViewsQueryBarProps = $props();

  /** A bar with no quick filters. */
  const NO_FILTERS: NonNullable<typeof quickFilters> = Object.freeze([]);
  /** A bar whose fields offer no presets. */
  const NO_PRESETS: NonNullable<typeof presets> = Object.freeze({});

  const uid = $props.id();
  const sheetId = `${uid}-sheet`;
  const root = getRoot("DataViewsQueryBar");
  const readPresets = () => {
    const { schema } = root.provider.collection;
    for (const field of Object.keys(presets ?? NO_PRESETS)) {
      if (schema.findField(field) === undefined) {
        throw new Error(
          `DataViewsQueryBar: the schema has no field "${field}" to offer presets for`,
        );
      }
    }
    return presets ?? NO_PRESETS;
  };
  // Checked while the part initialises, so a field the schema lacks fails
  // the mount.
  readPresets();

  let isSheetOpen = $state(false);
  // While the sheet is open, the bar and every part inside the sheet speak
  // through the sheet's own region: the page behind a modal dialog is inert,
  // and the root's region in it would go silent.
  const region = createAnnouncer({ latestOnly: true });
  const speaking: DataViewsRoot = {
    get provider() {
      return root.provider;
    },
    get messages() {
      return root.messages;
    },
    get names() {
      return root.names;
    },
    get scripted() {
      return root.scripted;
    },
    get inputs() {
      return root.inputs;
    },
    get announcer() {
      return isSheetOpen && root.scripted ? region : root.announcer;
    },
  };
  const bar = useMachine(createQueryBar, speaking, () => ({
    presets: readPresets(),
  }));
  const quick = useMachine(createQuickFilters, speaking, () => ({
    fields: quickFilters ?? NO_FILTERS,
  }));
  const view = $derived(bar.state);
  const { messages, names } = $derived(root);
  const { suggestions, searchOnly } = $derived(view);
  // Whether an address can say a query, as links and GET forms need.
  const linked = $derived(hasDestinations(root.provider));

  let rootRef = $state<HTMLDivElement>();
  let quickRef = $state<HTMLDivElement>();
  const findEntry = () =>
    rootRef?.querySelector<HTMLInputElement>(".ds.query-input-entry");

  // Narrow, the summary button is in the bar too, and keeps its focus.
  useFocusRequest(() => rootRef, bar, {
    get onlyIfLost() {
      return bar.state.searchOnly;
    },
  });
  useFocusRequest(() => quickRef, quick);
  useLinkFocusHandoff(
    () => rootRef,
    () => root.scripted,
  );
  useNarrowMode(
    () => rootRef,
    findEntry,
    () => bar.machine.setSearchOnly(true),
    () => {
      // Widened with the sheet open, as a phone turned: the summary that
      // opened it is gone, so the sheet closes and focus goes to the entry.
      const sheet = rootRef?.ownerDocument.getElementById(sheetId);
      if (sheet instanceof HTMLDialogElement && sheet.open) {
        sheet.close();
        findEntry()?.focus();
      }
      bar.machine.setSearchOnly(false);
    },
  );

  /** Whether an element is in a quick filter, which the bar is not. */
  const isInQuickFilters = (element: EventTarget | null): boolean =>
    element instanceof Node && quickRef?.contains(element) === true;
  const readControl = (element: EventTarget | null): string | undefined =>
    element instanceof Element
      ? element.closest<HTMLElement>("[data-control]")?.dataset["control"]
      : undefined;

  // A caller's own handler runs first, and can keep a key from the bar.
  const handleKeyDown = (
    event: KeyboardEvent & { currentTarget: HTMLDivElement },
  ): void => {
    onkeydown?.(event);
    const id = readControl(event.target);
    if (event.defaultPrevented || id === undefined) return;
    const input =
      event.target instanceof HTMLInputElement ? event.target : null;
    const isTaken = bar.machine.press(id, {
      ...readKeyPress(event, input),
      direction:
        getComputedStyle(event.currentTarget).direction === "rtl"
          ? "rtl"
          : "ltr",
    });
    if (isTaken) event.preventDefault();
  };
  const handleFocusOut = (
    event: FocusEvent & { currentTarget: HTMLDivElement },
  ): void => {
    onfocusout?.(event);
    // An open clause applies before the press on a quick filter lands.
    if (isInQuickFilters(event.relatedTarget)) bar.machine.leave();
  };
  // Focus going from a quick filter to a chip arrives there before what is
  // typed in a panel applies, which can remove that very chip.
  const handleQuickFocusOut = ({ relatedTarget }: FocusEvent): void => {
    if (isInQuickFilters(relatedTarget)) return;
    const control =
      relatedTarget instanceof Element
        ? relatedTarget.closest<HTMLElement>(".ds.query-input [data-control]")
        : null;
    const id = control?.dataset["control"];
    if (id !== undefined) bar.machine.arrive(id);
  };
  /** Hide each quick filter's panel, as the sheet shows over them. */
  const hidePanels = (): void => {
    for (const panel of quickRef?.querySelectorAll<HTMLElement>(
      ".ds.filter-button-panel",
    ) ?? []) {
      if (panel.matches(":popover-open")) panel.hidePopover();
    }
  };

  const isListed = $derived(
    suggestions.status === "open" || suggestions.status === "loading",
  );
  // The clear control shows only while there is something to clear: before
  // scripts, as a link to the query without its filters and search.
  const clear = $derived(
    view.clearable
      ? {
          onclear: () => bar.machine.clear(),
          clearLabel: messages.clearFiltersAndSearch,
          ...(root.scripted || view.clearHref === null
            ? {}
            : { clearHref: view.clearHref }),
        }
      : {},
  );
  const loading = $derived(
    suggestions.status === "loading"
      ? { loading: true as const, loadingLabel: suggestions.text }
      : {},
  );
</script>

<!-- Narrow, the entry only searches, and is named and prompted so, and the keys the description names reach no chip. The chips are then the sheet's: the entry holds none, so it shows its prompt. Before scripts, the stylesheet hides them. -->
{#snippet search()}<SearchForm {linked}><QueryInput label={label ?? (searchOnly ? messages.searchEntry({ noun: names.noun }) : messages.queryBar({ noun: names.noun }))} description={searchOnly ? undefined : messages.queryBarDescription} placeholder={searchOnly ? messages.searchEntryPlaceholder : messages.queryBarPlaceholder} bind:value={() => view.text, (text) => bar.machine.type(ENTRY_ID, text)} name={linked ? QUERY_KEYS.search : undefined} open={suggestions.status !== "closed"} options={suggestions.status === "open" || suggestions.status === "loading" ? suggestions.options : undefined} highlighted={(suggestions.status === "open" || suggestions.status === "loading" ? suggestions.highlighted : null) ?? undefined} onoptionselect={(id) => bar.machine.choose(id)} onhighlightchange={(id) => bar.machine.highlight(id ?? null)} emptyText={suggestions.status === "empty" ? suggestions.text : undefined} {...loading} footer={suggestions.status === "closed" ? undefined : (suggestions.footer ?? undefined)} bind:activeItem={() => view.tabStop, () => {}} hiddenLabel={messages.hiddenChips} {...clear}>{#if !searchOnly && view.clauses.length > 0}<QueryChips label={messages.appliedFilters}>{#each view.clauses as clause (clause.id)}<QueryBarChip {clause} bar={bar.machine} />{/each}</QueryChips>{/if}</QueryInput></SearchForm>{/snippet}

<!-- It hears the keys and focus of the controls inside, which carry the roles. Until scripts run, nothing moves the rows below the field, so the field stays in flow: `data-hydrated` comes after. A control the bar's keys do not serve, as Clear, still ends its list, by the bar's own id. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div {...rest} bind:this={rootRef} class={["ds data-views-query-bar", className]} data-hydrated={root.scripted ? "" : undefined} data-control={root.scripted ? "query-bar" : undefined} onkeydown={handleKeyDown} onfocusout={handleFocusOut} {@attach followFieldOverflow} {@attach reportFocus(() => { const { arrive, leave } = bar.machine; return { arrive: (id) => { if (isInQuickFilters(document.activeElement)) leave(); else arrive(id); }, leave }; })}>{#if quick.state.filters.length === 0}{@render search()}{:else}<div class="line">{@render search()}<div bind:this={quickRef} class="quick-filters" onfocusoutcapture={handleQuickFocusOut} {@attach reportFocus(() => quick.machine, { atOnce: true })}>{#each quick.state.filters as filter (filter.field)}<QuickFilter {filter} filters={quick.machine} {linked} />{/each}</div></div>{/if}<SummaryButton {sheetId} applied={view.applied} onshow={() => { hidePanels(); isSheetOpen = true; }} /><MessageLine notices={view.notices} bar={bar.machine} />{#if linked && !root.scripted}<FiltersDisclosure applied={view.applied} />{/if}</div>
<!-- Beside the bar, not in it: the bar's keys and focus never hear the sheet, and its modal dialog is drawn in the top layer anyway. -->
<Sheet id={sheetId} bar={bar.machine} scope={speaking} {region} {linked} bind:open={isSheetOpen} />

<!-- @component
A query bar narrows a collection with typed clauses and free text in one
field. Each clause is a query chip: a field, an operator and a value. It
places them in a **QueryInput**, whose suggestions it fills with fields,
operators and values as the person types. It commits each clause to the
store's query state, and it reads the chips, the counts and the current marks
from that state. Unlike **SearchInput**, which takes one piece of text, a
query bar builds structured clauses. Unlike Landscape's **Search Query
Editor**, it needs no grammar: every clause is built from suggestions.

Quick filters stand beside the field. In a narrow container the chips give
way to a button that opens them in a sheet. Before scripts run it is a GET
search form with links, and the filters form in a disclosure. The rest of the
props reach its outer `div`.

`import { DataViewsQueryBar } from "@canonical/dataviews-svelte";`

@throws Outside a root, and for a preset or a quick filter of a field the
schema lacks.

@implements ds:global_dataviews.component.query_bar

@experimental Pre-release: the whole surface is still settling, and this
name may change or move.
-->
