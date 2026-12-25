<script lang="ts">
  import type { SortTerm } from "@canonical/dataviews-core";
  import {
    createSortPanel,
    type SortChange,
  } from "@canonical/dataviews-core/bindings";
  import { Button } from "../../common/Button/index.js";
  import {
    reportFocus,
    useFocusHandoff,
    useFocusRequest,
  } from "../../focus/index.js";
  import { useMachine } from "../../reactivity/index.js";
  import getRoot from "../../scope/getRoot.js";
  import type { DataViewsSortPanelProps } from "./types.js";

  const {
    label,
    class: className,
    ...rest
  }: DataViewsSortPanelProps = $props();

  const baseId = $props.id();
  const root = getRoot("DataViewsSortPanel");
  let panelRef = $state<HTMLElement>();
  // Before the machine is held: observing it takes the links away, and the
  // focus on one is noted first.
  useFocusHandoff(
    () => panelRef,
    () => root.scripted,
  );
  /** The panel's machine takes no configuration: one identity for none. */
  const NO_CONFIG = Object.freeze({});
  const panel = useMachine(createSortPanel, root, () => NO_CONFIG);
  const { stated, summary } = $derived(panel.state);

  useFocusRequest(() => panelRef, panel);

  /** A term as the panel names it: by its field's label, with its direction. */
  const describe = ({ field, direction }: SortTerm): string =>
    root.messages.sortTerm({
      name: root.names.readFieldLabel(field),
      direction,
    });

  /** Each control of a term, the change it makes, and whether it is offered. */
  const listActions = (
    field: string,
    at: number,
  ): readonly {
    readonly action: "up" | "down" | "remove";
    readonly text: string;
    readonly change: SortChange;
    readonly offered: boolean;
  }[] => [
    {
      action: "up",
      text: root.messages.moveSortTermUp,
      change: { kind: "move", field, offset: -1 },
      offered: at > 0,
    },
    {
      action: "down",
      text: root.messages.moveSortTermDown,
      change: { kind: "move", field, offset: 1 },
      offered: at < stated.length - 1,
    },
    {
      action: "remove",
      text: root.messages.removeSortTerm,
      change: { kind: "remove", field },
      offered: true,
    },
  ];
</script>

<!-- The panel itself takes focus only from code, when the last term leaves. -->
<section {...rest} bind:this={panelRef} data-control="panel" tabindex="-1" aria-label={label ?? root.messages.sortPanel} class={["ds data-views-sort-panel", className]} {@attach reportFocus(() => panel.machine)}>{#if stated.length === 0}<p>{summary}</p>{:else}<ol>{#each stated as term, at (term.field)}{@const termId = `${baseId}-${term.field}`}<li><span id={termId}>{describe(term)}</span>{#each listActions(term.field, at) as { action, text, change, offered } (action)}{@const control = `${term.field}:${action}`}{#if root.scripted}<Button type="button" importance="tertiary" class={action === "remove" ? "remove" : undefined} data-field={term.field} data-control={control} aria-describedby={termId} disabled={!offered} onclick={() => panel.machine.change(change)}>{text}</Button>{:else}{@const destination = offered ? panel.machine.spellHref(change) : null}{#if destination !== null}<a href={destination} class={action === "remove" ? "remove" : undefined} data-control={control} aria-describedby={termId}>{text}</a>{/if}{/if}{/each}</li>{/each}</ol>{/if}</section>

<!-- @component
The collection's ordering as a list: each of the reader's terms in precedence
order, moved up, moved down or removed. Before scripts run, each change is a
link to the ordering it leads to, where the navigation adapter spells
addresses.

With no term of the reader's, it says what orders the rows instead: the
source's own order, or nothing. A term whose column a table hides is still
listed, so its sort can be seen and changed here. The root announces the new
ordering, or why the source refused it. The rest of the props reach its
`section`.

`import { DataViewsSortPanel } from "@canonical/dataviews-svelte";`

@throws Outside a root.

@implements ds:apps.subcomponent.data_views-sort_panel

@experimental Pre-release: the whole surface is still settling, and this
name may change or move.
-->
