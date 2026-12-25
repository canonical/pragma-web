<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object = RowRecord"
>
  import type {
    RowRecord,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import { createFilterInputs } from "@canonical/dataviews-core/bindings";
  import { untrack } from "svelte";
  import { Announcer } from "../../common/Announcer/index.js";
  import { scriptedContext } from "../../reactivity/index.js";
  import rootContext from "../../scope/rootContext.js";
  import useScope from "../../scope/useScope.svelte.js";
  import type { DataViewsProps } from "./types.js";

  const {
    provider,
    messages,
    labels,
    children,
  }: DataViewsProps<TFields, TRow> = $props();

  // A root never reads the root around it. A provider left out is refused as
  // any other value that is no provider.
  const scope = useScope(
    "DataViews",
    () => ({ provider: provider ?? null, messages, labels }),
    undefined,
  );
  const inputs = $derived(createFilterInputs({ provider: scope.provider }));

  const [, setRoot] = rootContext;
  setRoot({
    get provider() {
      return scope.provider;
    },
    get messages() {
      return scope.messages;
    },
    get names() {
      return scope.names;
    },
    get announcer() {
      return scope.announcer;
    },
    get scripted() {
      return scope.scripted;
    },
    get inputs() {
      return inputs;
    },
  });

  // The blocks that draw no provider's data, such as a chip, ask this alone.
  const [, setScripted] = scriptedContext;
  setScripted({
    get scripted() {
      return scope.scripted;
    },
  });

  // Keeps this root's filter records in step with the query while the root is
  // mounted: a link followed, a saved view or a reset moves them. Only another
  // provider's records start it again. The records do not count their
  // observers, so the root observes them, once.
  $effect(() => {
    const { observe } = inputs;
    return untrack(observe);
  });
</script>

{@render children?.()}{#if scope.region}<Announcer announcer={scope.region} />{/if}

<!-- @component
DataViews presents one collection of records with search, filters, sorting,
pagination and saved views around a renderer, such as a table or cards. Every
part reads and edits the same view, so each renderer shows the same query and
the same selection. Use it for machine inventories, order lists and audit
logs, where users narrow a large collection and act on what they find.

It puts one provider, and the words its parts speak, in their reach, and says
their outcomes through one polite live region, drawn after its children. A
second root over the same provider has its own region, and says nothing of
this one's commands. No element wraps the children.

`import { DataViews } from "@canonical/dataviews-svelte";`

@throws Over a provider `createDataViewsProvider` did not build, such as the
copy `$state` makes of one.

@implements ds:apps.pattern.data_views

@experimental Pre-release: the whole surface is still settling, and this
name may change or move.
-->
