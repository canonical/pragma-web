<script lang="ts">
  import { onDestroy } from "svelte";
  import { readRovingItem } from "../../../../common/Roving/index.js";
  import type { QueryChipSegmentProps } from "../../types.js";
  import chipContext from "../chipContext.js";
  import "@canonical/styles-dataviews/component/QueryChip/common/Segment/styles.css";

  const {
    children,
    label,
    condition,
    invalid = false,
    description,
    onactivate,
    class: className,
    "aria-describedby": hostDescribedBy,
    ...rest
  }: QueryChipSegmentProps = $props();

  /** Button attributes with no meaning on the plain-text form. */
  const BUTTON_ONLY = [
    "form",
    "formaction",
    "formenctype",
    "formmethod",
    "formnovalidate",
    "formtarget",
    "name",
    "value",
    "popovertarget",
    "popovertargetaction",
    "onfocus",
  ];

  let elementRef = $state<HTMLElement>();
  const uid = $props.id();
  const descriptionId = `${uid}-description`;
  const [getChip, , hasChip] = chipContext;
  // Outside a chip a segment is plain text.
  const chip = hasChip() ? getChip() : undefined;
  const record = {
    kind: "segment" as const,
    descriptionId,
    get invalid() {
      return invalid;
    },
    get description() {
      return description;
    },
    get interactive() {
      return onactivate !== undefined;
    },
    get element() {
      return elementRef;
    },
  };
  if (chip !== undefined) onDestroy(chip.register(record));

  const control = $derived(
    (rest as { "data-control"?: string })["data-control"],
  );
  const roving = readRovingItem(() => control);
  const isFirst = $derived(chip?.first === record);
  const isFlagged = $derived(invalid || (isFirst && chip?.refused === true));
  const isButton = $derived(
    onactivate !== undefined && chip?.scripted === true,
  );
  const describedBy = $derived(
    [
      description ? descriptionId : undefined,
      ...(isFirst && !chip?.disabled ? (chip?.faultIds ?? []) : []),
      hostDescribedBy,
    ]
      .filter(Boolean)
      .join(" ") || undefined,
  );
  // Before scripts run, a button's segment draws its plain-text form, which
  // takes no attribute that only a button has.
  const plain = $derived(
    Object.fromEntries(
      Object.entries(rest).filter(
        ([name]) => onactivate === undefined || !BUTTON_ONLY.includes(name),
      ),
    ),
  );
</script>

<!-- One glyph slot: the error's on a segment at fault or a refused chip's first segment, else the operator's condition mark. -->
{#snippet glyph()}{#if isFlagged || condition}<span class={isFlagged ? "glyph error" : "glyph"} data-fault={isFlagged ? "" : undefined} aria-hidden="true"></span>{/if}{/snippet}

{#if isButton}<button bind:this={elementRef} {...rest} type="button" class={["ds query-chip-segment", className]} data-condition={condition} data-invalid={invalid ? "" : undefined} {...roving.attributes} aria-label={label} aria-describedby={describedBy} disabled={chip?.disabled} onclick={() => onactivate?.()}>{@render glyph()}<span class="text">{@render children()}</span></button>{#if description}<!-- Spoken through the button's description only, not twice. --><span id={descriptionId} hidden>{description}</span>{/if}{:else}<span bind:this={elementRef} {...plain} aria-describedby={hostDescribedBy} class={["ds query-chip-segment", className]} data-condition={condition} data-invalid={invalid ? "" : undefined} data-disabled={chip?.disabled ? "" : undefined}>{@render glyph()}{#if label === undefined}<span class="text">{@render children()}</span>{:else}<span class="text" aria-hidden="true">{@render children()}</span><span class="assistive">{label}</span>{/if}</span>{/if}

<!-- @component
One settled part of a query chip, such as its field, its operator or its
value: a piece of text with its own fill, which can be activated on its own.
With `onactivate` it is a button once scripts run; before, and without, it is
plain text, whose description the chip draws after its last part.

@implements ds:global_dataviews.subcomponent.query_chip-segment
-->
