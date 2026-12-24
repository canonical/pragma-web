<script lang="ts">
  import { AssistiveText } from "../AssistiveText/index.js";

  /** What the dash is read as, such as the messages' `cellNotApplicable`. */
  const { label }: { label: string } = $props();
</script>

<span class="ds data-views-not-applicable"><span aria-hidden="true">—</span><AssistiveText>{label}</AssistiveText></span>

<!-- @component
What a cell draws where its field does not apply to the record's type: a
dash, read as its label, so a reader tells it from an empty value.

@implements ds:apps.subcomponent.data_views-not_applicable
-->
