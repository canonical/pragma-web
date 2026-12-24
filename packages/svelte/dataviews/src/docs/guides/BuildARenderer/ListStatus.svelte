<script lang="ts" module>
  import type {
    DataViewsMessages,
    DisplayStatus,
    RecordNoun,
  } from "@canonical/dataviews-core";
  import { DISPLAY_STATUS_PHASES } from "@canonical/dataviews-core/bindings";
  import type { SvelteHTMLElements } from "svelte/elements";

  type OwnProps = {
    /** The status the core resolved from the query and the result. */
    status: DisplayStatus;
    /** The words the status is said in. */
    messages: DataViewsMessages;
    /** What the records are called; left out, the messages' own word. */
    noun?: RecordNoun | undefined;
  };

  /**
   * The message for each status. A switch over every status, so a status the
   * core adds fails to compile here until it has a message.
   */
  const describe = (
    status: DisplayStatus,
    messages: DataViewsMessages,
    noun: RecordNoun | undefined,
  ): string => {
    switch (status.status) {
      case "pending":
        return messages.statusPending;
      case "failed":
        return messages.statusFailed({ reason: status.reason, noun });
      case "refused":
        return messages.statusRefused(status.reason);
      case "refresh-failed":
        return messages.statusRefreshFailed({ reason: status.reason, noun });
      case "stale":
        return messages.statusStale({ reason: status.reason, noun });
      case "no-access":
        return messages.statusNoAccess({ noun });
      case "no-results":
        return messages.statusNoResults({ noun });
      case "no-data":
        return messages.statusNoData;
    }
  };
</script>

<script lang="ts">
  const {
    status,
    messages,
    noun,
    ...rest
  }: OwnProps &
    Omit<SvelteHTMLElements["p"], keyof OwnProps | "children" | "role"> =
    $props();

  const isSettled = $derived(DISPLAY_STATUS_PHASES[status.status] === "terminal");
</script>

<p {...rest} data-status={status.status} role={isSettled ? "status" : undefined}>
  {describe(status, messages, noun)}
</p>

<!-- @component
What a list says in place of its rows, or above them. A settled outcome is a
polite status message. A passing state, such as loading, is shown and not
announced.

@implements ds:apps.subcomponent.list_status
-->
