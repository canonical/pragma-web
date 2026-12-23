<script lang="ts">
  import type { QueryBarOption } from "@canonical/dataviews-core/bindings";

  let {
    label,
    options,
    selected,
    multiple = false,
    busy = false,
    emptyText,
    describedby,
    onchoose,
    onkeydown,
  }: {
    label: string;
    options: readonly QueryBarOption[];
    selected: ReadonlySet<string>;
    multiple?: boolean;
    busy?: boolean;
    emptyText: string;
    describedby?: string | undefined;
    onchoose: (option: QueryBarOption) => void;
    /** What the list does not take, such as Escape. */
    onkeydown: (event: KeyboardEvent) => void;
  } = $props();

  const uid = $props.id();
  let list: HTMLElement;
  let focused = $state<number>();
  const stop = $derived(
    Math.min(
      focused ??
        Math.max(
          options.findIndex(({ id }) => selected.has(id)),
          0,
        ),
      options.length - 1,
    ),
  );
  // The step takes focus as it opens, and again where options that arrive or
  // leave took it from there: on the option at the stop, else on the list.
  let hasFocus = true;
  $effect(() => {
    const at = options[stop]?.id;
    if (!hasFocus) return;
    const { activeElement, body } = document;
    if (list.contains(activeElement) && activeElement !== list) return;
    if (focused !== undefined && activeElement !== body) return;
    const option = at === undefined ? list : list.children[stop];
    (option as HTMLElement).focus();
  });

  const press = (event: KeyboardEvent): void => {
    const next = {
      ArrowDown: stop + 1,
      ArrowUp: stop - 1,
      Home: 0,
      End: options.length - 1,
    }[event.key];
    const option = options[stop];
    if (next !== undefined) {
      const at = Math.min(Math.max(next, 0), options.length - 1);
      (list.children[at] as HTMLElement | undefined)?.focus();
    } else if (event.key === "Enter" || event.key === " ") {
      if (option && !option.current) onchoose(option);
    } else {
      onkeydown(event);
      return;
    }
    event.preventDefault();
  };
</script>

<div
  bind:this={list}
  role="listbox"
  class="ds data-views-query-bar-step-listbox"
  aria-label={label}
  aria-multiselectable={multiple || undefined}
  aria-busy={busy || undefined}
  aria-describedby={options.length === 0 ? `${uid}-empty` : describedby}
  tabindex={options.length === 0 ? 0 : -1}
  onkeydown={press}
  onfocusin={() => {
    hasFocus = true;
  }}
  onfocusout={({ relatedTarget }) => {
    // Focus going nowhere, as from an option that leaves, stays the list's.
    if (relatedTarget !== null && !list.contains(relatedTarget as Node)) {
      hasFocus = false;
    }
  }}
>
  {#each options as option, at (option.id)}
    {@const isSelected = selected.has(option.id)}
    <!-- The list takes the keys of its options. -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <div
      role="option"
      class="option"
      tabindex={at === stop ? 0 : -1}
      aria-label={[option.label, option.hint].filter(Boolean).join(", ")}
      aria-selected={multiple ? isSelected : isSelected || undefined}
      aria-disabled={option.current || undefined}
      onfocus={() => {
        focused = at;
      }}
      onclick={() => {
        focused = at;
        if (!option.current) onchoose(option);
      }}
    >
      {#if multiple}<span class="mark" aria-hidden="true"></span>{/if}
      <span class="label">{option.label}</span>
      {#if option.hint}<span class="hint">{option.hint}</span>{/if}
    </div>
  {/each}
</div>
{#if options.length === 0}
  <span id="{uid}-empty" class="empty">{emptyText}</span>
{/if}
