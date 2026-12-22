<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object"
>
  import type {
    DataViewsMessages,
    DataViewsProvider,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import {
    createFilterInputs,
    readProviderHost,
    resolveMessages,
  } from "@canonical/dataviews-core/bindings";
  import { type Snippet, tick, untrack } from "svelte";
  import { setDataViewsRoot } from "./context.js";

  let {
    provider,
    messages,
    children,
  }: {
    provider: DataViewsProvider<TFields, TRow>;
    messages?: Partial<DataViewsMessages>;
    children: Snippet;
  } = $props();

  // The parts read the widest provider; getDataViews narrows it back.
  const widest = $derived(provider as unknown as DataViewsProvider);
  const inputs = $derived(
    createFilterInputs({ host: readProviderHost(widest) }),
  );
  const words = $derived(resolveMessages(messages ?? {}));
  let hydrated = $state(false);
  // Edits made before the provider is observed; null once it is.
  let waiting: (() => void)[] | null = [];

  setDataViewsRoot({
    get provider() {
      return widest;
    },
    get filters() {
      return inputs.handles;
    },
    get messages() {
      return words;
    },
    get hydrated() {
      return hydrated;
    },
    applyEdit(edit) {
      if (waiting === null) edit();
      else waiting.push(edit);
    },
  });

  // Runs the provider's ports (source, location, views) while the root is
  // mounted. Only a replaced provider starts it again.
  $effect(() => {
    const { observe } = widest;
    return untrack(observe);
  });

  // Keeps the filter records in step with the query while mounted.
  $effect(() => {
    const { observe } = inputs;
    return untrack(observe);
  });

  // Tells the parts that scripts run, once, and applies what was edited before: links become buttons and boxes
  // are enabled. A link swapped for its button hands over the focus by the id
  // both carry, so a reader who tabbed to it before hydration keeps it.
  $effect(() => {
    const { id } = document.activeElement ?? {};
    hydrated = true;
    const edits = waiting ?? [];
    waiting = null;
    untrack(() => {
      for (const edit of edits) edit();
    });
    if (id) {
      tick().then(() => {
        if (document.activeElement === document.body) {
          document.getElementById(id)?.focus();
        }
      });
    }
  });
</script>

{@render children()}
