<script lang="ts">
  import { Badge } from "../../../../common/Badge/index.js";
  import { Button } from "../../../../common/Button/index.js";
  import { runInvokerFallback } from "../../../../common/Invoker/index.js";
  import getRoot from "../../../../scope/getRoot.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/SummaryButton/styles.css";

  const {
    sheetId,
    applied,
    onshow,
  }: {
    /** The id of the sheet's dialog, which the button shows. */
    sheetId: string;
    /** How many filters apply. */
    applied: number;
    /** Called as the button is pressed, before the dialog shows. */
    onshow: () => void;
  } = $props();

  const root = getRoot("DataViewsQueryBar");
  const { messages } = $derived(root);
</script>

<Button commandfor={sheetId} command="show-modal" type="button" importance="secondary" class="ds data-views-query-bar-summary-button summary" onclick={(event) => {
    // WebKit focuses no button it presses: focused, the summary is what the
    // dialog gives focus back to as it closes.
    event.currentTarget.focus({ preventScroll: true });
    onshow();
    runInvokerFallback(event);
  }}><!-- While filters apply, one hidden span carries the whole name, so no browser spaces its comma apart. -->{#if applied > 0}<span aria-hidden="true">{messages.filters}</span><span class="assistive">{messages.filters}, {messages.filtersApplied({ applied })}</span><Badge value={applied} title={messages.filtersApplied({ applied })} />{:else}{messages.filters}{/if}</Button>

<!-- @component
The narrow bar's summary of its filters, "Filters" with a badge counting those
that apply, which opens the sheet. A native button whose invoker command shows
the sheet's dialog modally, so it works before scripts run. Its name carries
the count the badge shows, in one visually hidden span.
-->
