<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object"
>
  import type {
    DisplayStatus,
    Facet,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import {
    areDisplayStatusesEqual,
    describeStatus,
    resolveDisplayStatus,
  } from "@canonical/dataviews-core/bindings";
  import { StatusItem } from "../../common/StatusItem/index.js";
  import { readChannel } from "../../reactivity/index.js";
  import usePartScope from "../../scope/usePartScope.svelte.js";
  import { BarDrawing } from "./common/BarDrawing/index.js";
  import isSameFacet from "./common/isSameFacet.js";
  import { RangeDrawing } from "./common/RangeDrawing/index.js";
  import readAnsweredFacets from "./common/readAnsweredFacets.js";
  import resolveChartStatus from "./common/resolveChartStatus.js";
  import type { DataViewsChartProps } from "./types.js";
  import "./styles.css";

  const {
    type,
    field,
    label: given,
    status: statusContent,
    provider,
    messages,
    labels,
    class: className,
    ...rest
  }: DataViewsChartProps<TFields, TRow> = $props();

  const scope = usePartScope("DataViewsChart", () => ({
    provider,
    messages,
    labels,
  }));
  const captionId = $props.id();

  /**
   * The number field a range is drawn against, whose declared bounds its
   * axis reaches. A bar chart reads no declaration: the source's values are
   * what it draws.
   */
  const bounds = $derived.by(() => {
    const declared = scope.provider.collection.schema.fields.find(
      (definition) => definition.field === field,
    );
    return declared?.kind === "number" ? declared : undefined;
  });
  /** The caption: the application's, or the field's label. */
  const label = $derived(given ?? scope.names.readFieldLabel(field));

  const { store } = $derived(scope.provider);
  const query = $derived(readChannel(store.query.state));
  const result = $derived(readChannel(store.result.state));
  // Busy while a request is in flight, and only then.
  const pending = $derived(result.pendingRequestId !== null);
  const answered = $derived(readAnsweredFacets(query, result));
  // The core's answer for the rows, at one reference while it says the same.
  let heldStatus: DisplayStatus | null = null;
  const shown = $derived.by(() => {
    const next = resolveDisplayStatus(query, result);
    if (!areDisplayStatusesEqual(heldStatus, next)) heldStatus = next;
    return heldStatus;
  });
  const status = $derived(
    resolveChartStatus(shown, answered !== null, pending),
  );

  // The field's facet, refused where the chart cannot draw it, and held at
  // one reference while it claims the same, so a result that moved another
  // field's facet draws nothing again here. Null
  // while no result answers the query; undefined where one answered without
  // this field. The last one answered is kept beside it, to stay in view
  // while the next is on its way.
  let heldFacet: Facet | null | undefined = null;
  let keptFacet: Facet | null | undefined = null;
  const facet = $derived.by(() => {
    if (type === "range" && bounds === undefined) {
      throw new Error(
        `DataViewsChart of type "range" draws a number field, and "${field}" is not one`,
      );
    }
    if (!scope.provider.capabilities.facets.includes(field)) {
      throw new Error(
        `DataViewsChart names "${field}", which the source does not facet`,
      );
    }
    const next = answered === null ? null : answered[field];
    if (!isSameFacet(heldFacet, next)) heldFacet = next;
    if (heldFacet !== null) keptFacet = heldFacet;
    if (type === "bar" && heldFacet?.kind === "range") {
      throw new Error(
        `DataViewsChart of type "bar" draws values, and "${field}" is a range`,
      );
    }
    if (type === "range" && heldFacet?.kind === "values") {
      throw new Error(
        `DataViewsChart of type "range" draws a range, and "${field}" holds values`,
      );
    }
    return heldFacet;
  });
  // Under a failure nothing is drawn, and while pending the last drawing,
  // so the figure keeps its height.
  const drawn = $derived.by(() => {
    const current = facet;
    if (status?.status === "failed") return null;
    return status?.status === "pending" ? keptFacet : current;
  });
  /** What stays in view while pending is out of date, and says so to no one. */
  const hidden = $derived(status?.status === "pending");
  // Ends that are numbers and finite: a range of NaN or of infinities has no
  // length to scale against, so it says what a range of nothing says.
  const span = $derived(
    drawn?.kind === "range" &&
      typeof drawn.min === "number" &&
      typeof drawn.max === "number" &&
      Number.isFinite(drawn.min) &&
      Number.isFinite(drawn.max)
      ? { min: drawn.min, max: drawn.max }
      : null,
  );

  /** The chart's status in its own words; a denial as the rows say it. */
  const describe = (stated: DisplayStatus): string => {
    switch (stated.status) {
      case "pending":
        return scope.messages.chartPending;
      case "failed":
        return scope.messages.chartFailed({ reason: stated.reason });
      case "refresh-failed":
        return scope.messages.chartRefreshFailed({ reason: stated.reason });
      default:
        return describeStatus(stated, scope.messages, scope.names);
    }
  };
</script>

{#snippet said(text: string)}<p aria-hidden={hidden ? "true" : undefined}>{text}</p>{/snippet}

<figure {...rest} class={["ds data-chart", className]} aria-labelledby={captionId} aria-busy={pending}>
  <figcaption id={captionId}>{label}</figcaption>
  {#if status}<StatusItem {status} content={statusContent} {describe} />{/if}
  {#if drawn === undefined}{@render said(type === "bar" ? scope.messages.facetCountsAbsent : scope.messages.facetRangeAbsent)}{:else if drawn?.kind === "values"}{#if drawn.values.length === 0}{@render said(scope.messages.facetValuesNone)}{:else}<BarDrawing {label} {field} values={drawn.values} {hidden} messages={scope.messages} names={scope.names} />{/if}{:else if drawn?.kind === "range"}{#if span}<RangeDrawing {label} min={span.min} max={span.max} lowerBound={bounds?.min} upperBound={bounds?.max} {hidden} messages={scope.messages} />{:else}{@render said(scope.messages.facetValuesNone)}{/if}{/if}
</figure>

<!-- @component
A chart of one field's facet, inside a root or over a provider of its own:
the field's values as bars, each as long as its count, or a number field's
range as a band on an axis, with the same numbers in a table beneath. Its
status is its own facet's, not its rows': it says that it is loading above
its last drawing, which it keeps in view and hides from assistive technology
until the next arrives.

No entry of the package exports it: a story or a test imports it from
`src/lib/pattern/DataViewsChart`.

@throws With neither a provider nor a root; over a provider
`createDataViewsProvider` did not build; as a range over a field that is no
number; over a field the source does not facet; and as bars over a range, or
as a range over values.

@experimental A prototype that no entry of the package exports: its shape
may change, or it may be withdrawn.
-->
