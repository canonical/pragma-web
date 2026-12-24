<script lang="ts">
  import type { ReadonlyChannel } from "@canonical/dataviews-core";
  import { readPageSelection } from "@canonical/dataviews-core/bindings";
  import { CheckboxInput } from "@canonical/svelte-ds-global-form";
  import { readChannel } from "../../../../reactivity/index.js";
  import type { PartScope } from "../../../../scope/types.js";

  const {
    ids,
    scope,
  }: {
    /** The identities of the cards displayed. */
    ids: ReadonlyChannel<readonly string[]>;
    /** The provider and words the cards work with. */
    scope: PartScope;
  } = $props();

  const inputId = $props.id();
  const { selection } = $derived(scope.provider.store);
  /** How much of the page is selected, read again as either moves. */
  const readPage = () => {
    readChannel(selection.state);
    return readPageSelection(selection, readChannel(ids));
  };
  const page = $derived(readPage());

  /** Shows a page of which some cards are selected and not all. */
  const markMixed = (input: HTMLInputElement): void => {
    input.indeterminate = page.mixed;
  };
</script>

<div class="select-all"><CheckboxInput id={inputId} bind:checked={() => page.checked, () => readPage().toggle()} disabled={!scope.scripted} {@attach markMixed} /><label for={inputId}>{scope.messages.selectAllRows({ noun: scope.names.noun })}</label></div>

<!-- @component
The checkbox that selects every card on the page. Its scope is the cards
displayed, which its label says: it adds and removes exactly those identities
and leaves a selection made elsewhere in the collection alone.

@experimental Private to the prototype cards, and may change with them.
-->
