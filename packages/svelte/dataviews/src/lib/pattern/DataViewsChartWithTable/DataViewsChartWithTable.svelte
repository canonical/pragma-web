<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object, TValues extends object"
>
  import type { SchemaFieldDefinition } from "@canonical/dataviews-core";
  import rootContext from "../../scope/rootContext.js";
  import { DataViews } from "../DataViews/index.js";
  import { Switched } from "./common/Switched/index.js";
  import type { DataViewsChartWithTableProps } from "./types.js";

  const {
    provider,
    messages,
    labels,
    ...rest
  }: DataViewsChartWithTableProps<TFields, TRow, TValues> = $props();

  const [, , hasRoot] = rootContext;
  // svelte-ignore state_referenced_locally
  // Checked while the part initialises, so a wrong mount fails at once.
  if (provider === undefined && !hasRoot()) {
    throw new Error(
      "DataViewsChartWithTable must be used inside a DataViews root, or given a provider",
    );
  }
</script>

<!-- Given a provider, the part is a root of its own: the chart, the table and the switch then read one provider, one set of words and one live region, as they do inside the application's root. -->
{#if provider === undefined}<Switched {...rest} />{:else}<DataViews {provider} {messages} {labels}><Switched {...rest} /></DataViews>{/if}

<!-- @component
A chart and the table of its records behind one switch, inside a root or over
a provider of their own: the chart shows first, and the table is a press
away. Both read one provider, so choosing asks the source for nothing, and a
selection made in the table holds when the chart is shown and the table comes
back.

The switch is the renderer switch, after the drawing at the inline end: a
"Chart" and a "Table" button, the chosen one pressed, in a group named by
`label` or the words' own `renderer`. Each is a region named for it, and the
chart keeps its caption and its own table of numbers as its text alternative.
The choice is held while the part is on the page, and written to neither the
address nor a saved view. Before scripts run the chart is drawn alone in its
named region, with no choice to make.

No entry of the package exports it: a story or a test imports it from
`src/lib/pattern/DataViewsChartWithTable`.

@throws With neither a provider nor a root; over a provider
`createDataViewsProvider` did not build; and where the chart or the table
would throw.

@experimental A prototype that no entry of the package exports: its shape
may change, or it may be withdrawn.
-->
