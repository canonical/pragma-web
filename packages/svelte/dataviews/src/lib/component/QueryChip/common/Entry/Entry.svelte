<script lang="ts">
  import { onDestroy } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import { queryEntryContext } from "../../../../common/QueryEntry/index.js";
  import { readRovingItem } from "../../../../common/Roving/index.js";
  import type { QueryChipEntryProps } from "../../types.js";
  import chipContext from "../chipContext.js";
  import "@canonical/styles-dataviews/component/QueryChip/common/Entry/styles.css";

  let {
    value = $bindable(),
    label,
    template,
    formatDescription,
    suffix,
    invalid = false,
    description,
    class: className,
    "aria-describedby": hostDescribedBy,
    ...rest
  }: QueryChipEntryProps = $props();

  let elementRef = $state<HTMLElement>();
  const uid = $props.id();
  const descriptionId = `${uid}-description`;
  const formatId = `${uid}-format`;
  const [getChip, , hasChip] = chipContext;
  const chip = hasChip() ? getChip() : undefined;
  if (chip !== undefined) {
    onDestroy(
      chip.register({
        kind: "entry",
        descriptionId,
        get invalid() {
          return invalid;
        },
        get description() {
          return description;
        },
        interactive: true,
        get element() {
          return elementRef;
        },
      }),
    );
  }
  const [getCombobox, , hasCombobox] = queryEntryContext;
  const combobox = hasCombobox() ? getCombobox() : undefined;
  const roving = readRovingItem(() =>
    chip?.id === undefined ? undefined : `${chip.id}:entry`,
  );

  const attributes = $derived.by(() => {
    const own: HTMLInputAttributes = {
      ...rest,
      type: "text",
      class: ["input", className],
      "aria-label": label,
      "aria-invalid": invalid ? true : undefined,
      // The format in words always comes first, then the fault, then the
      // host's own.
      "aria-describedby":
        [
          formatDescription ? formatId : undefined,
          invalid ? descriptionId : undefined,
          hostDescribedBy,
        ]
          .filter(Boolean)
          .join(" ") || undefined,
      disabled: chip?.disabled,
      ...roving.attributes,
    };
    return combobox === undefined ? own : combobox.getInputProps(own);
  });
</script>

<!-- An entry is drawn only once scripts run: without them nothing can read what is typed. -->
{#if chip?.scripted}<span bind:this={elementRef} class="ds query-chip-entry" data-invalid={invalid ? "" : undefined}><input {...attributes} bind:value />{#if template}<!-- What is typed holds its place, so the rest of the template shows after it. --><span class="template" aria-hidden="true"><span class="typed">{value}</span>{template.slice(value.length)}</span>{/if}{#if suffix}<span class="suffix">{suffix}</span>{/if}{#if formatDescription}<span id={formatId} hidden>{formatDescription}</span>{/if}{#if invalid}<span id={descriptionId} hidden>{description}</span>{/if}</span>{/if}

<!-- @component
The part of a query chip being typed or edited: a text input inside the chip,
where its field, operator or value is chosen. A chip holds at most one. Bind
`value`; inside a query input it is a combobox over the input's suggestions.

@implements ds:global_dataviews.subcomponent.query_chip-entry
-->
