<script lang="ts">
  import { untrack } from "svelte";
  import { followReset } from "../../../../reactivity/index.js";
  import getRoot from "../../../../scope/getRoot.js";
  import type { ControlOf, FilterCommands } from "../types.js";
  import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsFilters/common/PresenceFilter/styles.css";

  const {
    control,
    filters,
  }: {
    control: ControlOf<"presence">;
    filters: FilterCommands;
  } = $props();

  const baseId = $props.id();
  const root = getRoot("DataViewsFilters");
  // Radios group by their name, so without an address they take one of their
  // own once scripts run; before, nothing may be submitted.
  const name = $derived(control.name ?? (root.scripted ? baseId : undefined));

  type Choice = (typeof control.choices)[number];
  /**
   * What binds one radio, each a group of its own. A radio that is bound, and
   * no other, keeps what a reader chose before scripts started. Svelte tells
   * of that choice late: without an address the radios have taken their name
   * by then, and the browser may have left the wrong one checked. So the
   * radio is asked as soon as it is on the page, and a choice told again, or
   * the one already standing, changes nothing.
   */
  const bindChoice = (readChoice: () => Choice) => {
    const choose = (): void => {
      const { id, checked } = readChoice();
      if (!checked) filters.choose(id);
    };
    return {
      get chosen(): string | null {
        const { value, checked } = readChoice();
        return checked ? value : null;
      },
      // No value where another radio took this one's place, or as the form is
      // reset, which clears what applies.
      set chosen(next: string | null | undefined) {
        if (next === readChoice().value) choose();
      },
      /**
       * Tells the machine of a choice made before scripts started, and gives
       * way to one: two radios without a name may both be checked, and must
       * not be as they take one.
       */
      adoptChoice(input: HTMLInputElement): void {
        if (!input.checked) return;
        untrack(() => {
          if (!input.defaultChecked) choose();
          input.checked = readChoice().checked;
        });
      },
    };
  };
  /**
   * Checks "Any", which asks nothing, once a reset has left no radio checked:
   * where it stood already, the state tells of nothing new. Marked in the
   * markup, it would hide from Svelte a choice made before scripts started.
   */
  const checkAny = (group: HTMLFieldSetElement): void => {
    const any = [...group.querySelectorAll("input")].find(
      ({ value }) => value === "",
    );
    if (any !== undefined) any.checked = true;
  };
</script>

<fieldset class="ds data-views-filters-presence" {@attach followReset(checkAny)}><legend class="legend">{control.label}</legend>{#each control.choices as choice, place (choice.id)}{@const { id, label, value, disabled, count } = choice}{@const bound = bindChoice(() => choice)}<div class="option"><label><input type="radio" {name} {value} bind:group={bound.chosen} {disabled} aria-describedby={count === null ? undefined : `${baseId}-count-${place}`} data-control={id} {@attach bound.adoptChoice} />{label}</label>{#if count !== null}<span id="{baseId}-count-{place}" class="count">{count}</span>{/if}</div>{/each}</fieldset>

<!-- @component
One presence filter: a group of three radios, any record, records that hold a
value, and records that hold none. The arrow keys move within it natively,
choosing each radio they reach.

@implements ds:apps.subcomponent.data_views_filters-presence_filter
-->
