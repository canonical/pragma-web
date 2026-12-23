<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object"
>
  import type {
    DataViewsProvider,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import {
    createAnnouncer,
    createFilterInputs,
    readProviderHost,
    resolveLabels,
    resolveMessages,
  } from "@canonical/dataviews-core/bindings";
  import { tick, untrack } from "svelte";
  import type { DataViewsProps } from "../../types/api/root.js";
  import readChannel from "../reactivity/readChannel.js";
  import { setRoot } from "./context.js";

  let {
    provider,
    messages = {},
    labels,
    children,
  }: DataViewsProps<TFields, TRow> = $props();

  // The parts read the widest provider; getDataViews narrows it back.
  const widest = $derived(provider as unknown as DataViewsProvider);
  const words = $derived(resolveMessages(messages));
  const names = $derived(resolveLabels(provider.collection, labels));
  const inputs = $derived(
    createFilterInputs({ host: readProviderHost(widest) }),
  );
  const announcer = createAnnouncer();
  let hydrated = $state(false);

  setRoot({
    get provider() {
      return widest;
    },
    get handles() {
      return inputs.handles;
    },
    get endSessions() {
      return inputs.endSessions;
    },
    get messages() {
      return words;
    },
    get names() {
      return names;
    },
    announcer,
    get hydrated() {
      return hydrated;
    },
  });

  // Runs the provider's ports and keeps the filters in step with the query
  // while the root is mounted. Only a replaced provider starts them again.
  $effect(() => {
    const observers = [widest.observe, inputs.observe];
    const stops = untrack(() => observers.map((observe) => observe()));
    return () => {
      for (const stop of stops) stop();
    };
  });
  // Lets the announcer speak while the root is mounted.
  $effect(announcer.observe);
  // Reads the link that has the focus before any part is observed: the core
  // spells no href from then on, and the link goes.
  let handedId: string | undefined;
  $effect.pre(() => {
    handedId = document.activeElement?.id;
  });
  // Tells the parts, once, that scripts run: links become buttons. The
  // button takes the focus of the link it replaces, by the id both carry.
  $effect(() => {
    hydrated = true;
    if (!handedId) return;
    const id = handedId;
    tick().then(() => {
      if (document.activeElement === document.body) {
        document.getElementById(id)?.focus();
      }
    });
  });
</script>

{@render children?.()}
<div
  class="ds data-views-announcer"
  aria-live="polite"
  aria-relevant="additions"
>
  {#each readChannel(announcer.state) as { id, words: said } (id)}
    <p>{said.join(" ")}</p>
  {/each}
</div>
