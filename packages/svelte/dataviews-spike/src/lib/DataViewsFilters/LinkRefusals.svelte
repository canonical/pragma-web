<script lang="ts">
  import {
    isNarrowingIssue,
    QUERY_KEYS,
    type QueryIssue,
    readProviderHost,
  } from "@canonical/dataviews-core/bindings";
  import { tick } from "svelte";
  import { getRoot } from "../DataViews/context.js";
  import useSpelled from "../reactivity/useSpelled.svelte.js";
  import ClearControl from "./ClearControl.svelte";

  let { issues }: { issues: readonly QueryIssue[] } = $props();

  const uid = $props.id();
  const root = getRoot();
  const host = $derived(readProviderHost(root.provider));

  const nameParameter = (
    parameter: string,
    params: URLSearchParams,
  ): string => {
    const { messages, names } = root;
    switch (parameter) {
      case QUERY_KEYS.search:
        return messages.search;
      case QUERY_KEYS.sort:
        return messages.sortPanel;
      case QUERY_KEYS.page:
      case QUERY_KEYS.cursor:
        return messages.page;
      case QUERY_KEYS.size:
        return messages.rowsPerPage({ noun: names.noun });
      default:
        return (
          params
            .getAll(QUERY_KEYS.group)
            .map(names.readFieldLabel)
            .join(", ") || messages.grouping
        );
    }
  };
  const rows = useSpelled(root, () => {
    const params = host.navigation.read();
    return issues.map((issue) => {
      const { field, parameter, code, reason } = issue;
      const rest = new URLSearchParams(params);
      rest.delete(parameter);
      return {
        key: JSON.stringify([parameter, code, reason]),
        parameter,
        reason,
        name:
          field === null
            ? nameParameter(parameter, params)
            : root.names.readFieldLabel(field),
        // For a clause that withheld the query and that the address carries.
        isClearable: isNarrowingIssue(issue) && params.has(parameter),
        href: host.navigation.spellHref?.(rest) ?? null,
      };
    });
  });
  let list = $state<HTMLElement>();
  const clear = async (parameter: string, button: Element | null) => {
    const buttons = [...(list?.querySelectorAll("button") ?? [])];
    const at = buttons.findIndex((one) => one === button);
    host.clearRefused(parameter);
    await tick();
    // The next Clear, else the one before; the last leaves it to the form.
    (buttons[at + 1] ?? buttons[at - 1])?.focus();
  };
</script>

{#if rows.current.length > 0}
  <div class="ds data-views-filters-link-refusals">
    <p id={uid} class="label">{root.messages.linkRefusals}</p>
    <ul bind:this={list} class="list" aria-labelledby={uid}>
      {#each rows.current as { key, parameter, reason, name, isClearable, href } (key)}
        <li>
          <span class="reason"
            >{root.messages.clauseRefused({ name, reason })}</span
          >
          {#if isClearable}
            <ClearControl
              {name}
              {href}
              onclear={() => clear(parameter, document.activeElement)}
            />
          {/if}
        </li>
      {/each}
    </ul>
  </div>
{/if}
