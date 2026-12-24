<script lang="ts">
  import {
    type QueryBarSheet,
    readKeyPress,
  } from "@canonical/dataviews-core/bindings";
  import { Button } from "../../../../../../common/Button/index.js";
  import { readChannel } from "../../../../../../reactivity/index.js";
  import getRoot from "../../../../../../scope/getRoot.js";
  import { StepListbox } from "../StepListbox/index.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/Sheet/common/AddFilterWalk/styles.css";

  const {
    sheet,
  }: {
    /** The sheet's machine, whose walk this draws and commands. */
    sheet: QueryBarSheet;
  } = $props();

  const baseId = $props.id();
  const inputId = `${baseId}-input`;
  const formatId = `${baseId}-format`;
  const faultId = `${baseId}-invalid`;
  const root = getRoot("DataViewsQueryBar");
  const { messages } = $derived(root);
  const walk = $derived(readChannel(sheet.state).walk);

  /** The ids of the texts that describe a control, or none. */
  const joinIds = (...ids: readonly (string | false)[]): string | undefined =>
    ids.filter(Boolean).join(" ") || undefined;

  const handleKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement;
    const isTaken = sheet.press(
      target.dataset["control"] ?? "",
      readKeyPress(event, target instanceof HTMLInputElement ? target : null),
    );
    if (isTaken) event.preventDefault();
  };
</script>

<!-- It hears the keys of the controls inside, which carry the roles. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class={["ds data-views-query-bar-add-filter-walk", walk.step !== "closed" && "open"]} onkeydown={handleKeyDown}>{#if walk.step === "closed"}<Button type="button" importance="secondary" class="add" data-control={walk.id} onclick={() => sheet.startWalk()}>{messages.addFilter}</Button>{:else}<div class="bar"><Button type="button" importance="tertiary" class="back" onclick={() => sheet.goBack()}>{messages.goBack}</Button><span class="step">{walk.label}</span></div>{#if walk.kind === "list"}{#key walk.step}<StepListbox list={walk} onchoose={sheet.choose} aria-describedby={joinIds(walk.fault !== null && faultId)} />{/key}{:else}<div class="typed"><label class="label" for={inputId}>{walk.inputLabel}</label><input id={inputId} class="input" type="text" data-control={walk.id} placeholder={walk.template ?? undefined} aria-invalid={walk.fault === null ? undefined : true} aria-describedby={joinIds(walk.format !== null && formatId, walk.fault !== null && faultId)} bind:value={() => walk.value, (text) => sheet.type(text)} />{#if walk.format !== null}<span id={formatId} class="format">{walk.format}</span>{/if}</div>{/if}{#if walk.fault !== null}<span id={faultId} class="invalid">{walk.fault}</span>{/if}{#if walk.step === "value"}<Button type="button" importance="primary" class="commit" onclick={() => sheet.add()}>{messages.addClause}</Button>{/if}{/if}</div>

<!-- @component
The sheet's "Add filter": a button that walks field, operator and value inside
the sheet, one step at a time, and adds the filter once it is complete. Each
step is a listbox named by it; a typed value is a labelled input with its
format. The last step has an Add button. Back returns a step, or leaves from
the first; Escape leaves the walk, never the sheet.
-->
