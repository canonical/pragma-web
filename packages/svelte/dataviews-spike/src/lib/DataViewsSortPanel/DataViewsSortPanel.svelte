<script lang="ts">
  import { createSortControls } from "@canonical/dataviews-core/bindings";
  import { getRoot } from "../DataViews/context.js";
  import followFocus from "../focus/followFocus.svelte.js";
  import useMachine from "../reactivity/useMachine.svelte.js";
  import useSpelled from "../reactivity/useSpelled.svelte.js";

  let { label }: { label?: string | undefined } = $props();

  const uid = $props.id();
  const root = getRoot();
  const sort = useMachine(createSortControls, () => ({}));
  const { stated, summary } = $derived(sort.state);

  const terms = useSpelled(root, () =>
    stated.map(({ field, direction }, at) => ({
      field,
      text: root.messages.sortTerm({
        name: root.names.readFieldLabel(field),
        direction,
      }),
      actions: (
        [
          {
            action: "up",
            text: root.messages.moveSortTermUp,
            change: { kind: "move", field, offset: -1 },
            isOffered: at > 0,
          },
          {
            action: "down",
            text: root.messages.moveSortTermDown,
            change: { kind: "move", field, offset: 1 },
            isOffered: at < stated.length - 1,
          },
          {
            action: "remove",
            text: root.messages.removeSortTerm,
            change: { kind: "remove", field },
            isOffered: true,
          },
        ] as const
      ).map((action) => ({
        ...action,
        href:
          root.hydrated || !action.isOffered
            ? null
            : sort.machine.spellHref(action.change),
      })),
    })),
  );
</script>

<!-- The panel itself takes focus only when the last term leaves. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<section
  class="ds data-views-sort-panel"
  data-control="panel"
  tabindex="-1"
  aria-label={label ?? root.messages.sortPanel}
  {@attach followFocus(() => sort.machine)}
>
  {#if stated.length === 0}
    <p>{summary}</p>
  {:else}
    <ol>
      {#each terms.current as { field, text: term, actions } (field)}
        <li>
          <span id="{uid}-{field}">{term}</span>
          {#each actions as { action, text, change, isOffered, href } (action)}
            {@const names = {
              id: `${uid}-${field}-${action}`,
              "data-control": `${field}:${action}`,
              "aria-describedby": `${uid}-${field}`,
            }}
            {#if root.hydrated}
              <button
                {...names}
                type="button"
                class="ds button tertiary"
                disabled={!isOffered}
                onclick={() => sort.machine.change(change)}>{text}</button
              >
            {:else if href !== null}
              <a {...names} {href}>{text}</a>
            {/if}
          {/each}
        </li>
      {/each}
    </ol>
  {/if}
</section>
