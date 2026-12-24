<script
  lang="ts"
  generics="TFields extends readonly SchemaFieldDefinition[], TRow extends object"
>
  import type {
    Collection,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import { getDataViews } from "../../../lib/scope/index.js";
  import ScopedRecordList from "./ScopedRecordList.svelte";
  import type { RecordListProps } from "./types.js";

  const {
    collection,
    ...props
  }: RecordListProps<TRow> & {
    /** The very collection the root's provider was built over. */
    collection: Collection<TFields, TRow>;
  } = $props();

  // Read once, as the list starts: a collection is a constant of its module.
  // svelte-ignore state_referenced_locally
  const scope = getDataViews(collection);
</script>

<ScopedRecordList {...props} {scope} />

<!-- @component
The connected twin: the same list over the enclosing `DataViews` root, which
observes the provider. Outside a root, `getDataViews` throws.
-->
