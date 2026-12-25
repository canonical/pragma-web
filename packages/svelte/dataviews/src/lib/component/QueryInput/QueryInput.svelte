<script lang="ts">
  import type { HTMLInputAttributes } from "svelte/elements";
  import { Button } from "../../common/Button/index.js";
  import { Icon } from "../../common/Icon/index.js";
  import { queryEntryContext } from "../../common/QueryEntry/index.js";
  import { rovingContext } from "../../common/Roving/index.js";
  import { chipsContext } from "../../group/QueryChips/index.js";
  import { useScripted } from "../../reactivity/index.js";
  import { Suggestions } from "./common/Suggestions/index.js";
  import layOutChips from "./layOutChips.js";
  import type { QueryInputProps } from "./types.js";
  import "@canonical/styles-dataviews/component/QueryInput/styles.css";
  import "@canonical/styles-dataviews/component/QueryInput/common/Entry/styles.css";

  /** The id of the input's own entry among the toolbar's controls. */
  const ENTRY_CONTROL = "entry";

  let {
    label,
    description,
    children,
    value = $bindable(),
    placeholder,
    options = [],
    open = false,
    highlighted,
    onoptionselect,
    onhighlightchange,
    loading = false,
    loadingLabel,
    emptyText,
    footer,
    disabled = false,
    onclear,
    clearHref,
    clearLabel,
    activeItem = $bindable(ENTRY_CONTROL),
    hiddenLabel,
    id,
    class: className,
    style,
    ...rest
  }: QueryInputProps = $props();

  const scope = useScripted();
  const baseId = $props.id();
  const descriptionId = `${baseId}-description`;
  const listboxId = `${baseId}-listbox`;
  const footerId = `${baseId}-footer`;
  // An anchor name is a dashed identifier, which a generated id need not be.
  const anchorName = `--query-input-${baseId.replace(/[^\w-]/g, "")}`;
  // From the option's id, percent-encoded, since an id reference holds no
  // whitespace.
  const readOptionId = (optionId: string): string =>
    `${baseId}-option-${encodeURIComponent(optionId)}`;

  /**
   * How many chips the list inside holds: a server knows it as well. Kept
   * outside the reactive state, with a mark beside it that changes with it:
   * a chip takes itself away as it is destroyed, where a read of the state
   * answers what stood before the drawing under way.
   */
  let held = 0;
  let mark = $state.raw({});
  const countHeld = (): number => {
    void mark;
    return held;
  };
  const [, setHolder] = chipsContext;
  setHolder({
    listed: false,
    hold: () => {
      // The words for the chips an unfocused field hides are the host's.
      if (hiddenLabel === undefined) {
        throw new Error("QueryInput: `hiddenLabel` is required with chips.");
      }
      held += 1;
      mark = {};
      return () => {
        held -= 1;
        mark = {};
      };
    },
  });
  const isOpen = $derived(scope.scripted && open && !disabled);

  /**
   * An entry's input as a combobox: the one that holds the stop controls the
   * suggestions while they show, and the other reads as collapsed.
   */
  const getEntryProps = (
    holdsStop: boolean,
    entryProps: HTMLInputAttributes,
  ): HTMLInputAttributes => {
    const serves = isOpen && holdsStop;
    return {
      ...entryProps,
      // A click in the text highlights nothing, so Tab takes what is typed.
      onclick: (event) => {
        entryProps.onclick?.(event);
        if (serves) onhighlightchange?.(undefined);
      },
      role: "combobox",
      autocomplete: "off",
      "aria-autocomplete": "list",
      "aria-expanded": serves,
      ...(serves
        ? {
            "aria-controls": listboxId,
            "aria-activedescendant":
              highlighted === undefined ? undefined : readOptionId(highlighted),
            "aria-describedby":
              [entryProps["aria-describedby"], footer ? footerId : undefined]
                .filter(Boolean)
                .join(" ") || undefined,
            style: [entryProps.style, `anchor-name: ${anchorName}`]
              .filter(Boolean)
              .join("; "),
          }
        : {}),
    };
  };

  const [, setRoving] = rovingContext;
  setRoving({
    get activeItem() {
      return activeItem;
    },
  });
  const [, setQueryEntry] = queryEntryContext;
  setQueryEntry({
    getInputProps: (entryProps) =>
      getEntryProps(activeItem !== ENTRY_CONTROL, entryProps),
  });

  let entryRef = $state<HTMLInputElement>();
  let hiddenCount = $state(0);
  let measure = (): void => {};
  // Measures the chips again once the list holds another number of them: a
  // chip that comes or goes moves every one after it.
  $effect(() => {
    countHeld();
    measure();
  });
  /**
   * A press on the field outside the chips, the entry and the clear control,
   * such as on its padding, the search icon or the hidden count, goes to the
   * entry.
   */
  const handleFieldPress = (event: MouseEvent): void => {
    const target = event.target as Element;
    const entry = entryRef;
    if (entry === undefined || entry.disabled || target === entry) return;
    // Safari and macOS Firefox focus no button on a press, so focus would
    // drop to the page and the wrapped field collapse before the click
    // lands: the pressed control takes focus itself.
    const control = target.closest<HTMLElement>("button, a");
    if (control !== null) {
      event.preventDefault();
      control.focus();
      return;
    }
    if (target.closest(".ds.query-chip") !== null) {
      // A press on a chip's text, gaps or padding, which take no focus,
      // keeps focus where it is, as in a chip's open entry.
      if (target.closest("input") === null) event.preventDefault();
      return;
    }
    event.preventDefault();
    entry.focus();
  };

  /** The stop follows focus onto another control of the toolbar. */
  const followStop = (event: FocusEvent): void => {
    const control = (event.target as Element).closest<HTMLElement>(
      "[data-control]",
    )?.dataset["control"];
    if (control !== undefined && control !== activeItem) activeItem = control;
  };

  // The status region's text changes once as loading or the empty list
  // begins, so each is announced once.
  const status = $derived.by(() => {
    if (!isOpen) return undefined;
    if (loading) return loadingLabel;
    return options.length === 0 ? emptyText : undefined;
  });

  // Before scripts run the entry is a plain search input, which submits with
  // the host's GET form when it has a name, and is inert without one. Once
  // they run it is the combobox that controls the suggestions. It is one
  // element throughout, so it keeps its focus and what was typed in it.
  const entryAttributes = $derived.by((): HTMLInputAttributes => {
    const own: HTMLInputAttributes = {
      ...rest,
      "aria-label": label,
      // The placeholder shows only while no chip is held.
      placeholder: countHeld() > 0 ? undefined : placeholder,
    };
    if (!scope.scripted) {
      return {
        ...own,
        type: "search",
        disabled: disabled || rest.name === undefined,
      };
    }
    return {
      ...getEntryProps(activeItem === ENTRY_CONTROL, {
        ...own,
        disabled,
        tabindex: activeItem === ENTRY_CONTROL ? 0 : -1,
        "data-control": ENTRY_CONTROL,
      } as HTMLInputAttributes),
      type: "text",
    };
  });
</script>

<!-- Focus moving within the field only measures its chips again. -->
<div {id} {style} class={["ds query-input", className]} data-disabled={disabled ? "" : undefined} data-overflowing={hiddenCount > 0 ? "" : undefined} onfocusin={() => measure()} onfocusout={() => measure()}>
  <!-- A press on the field's padding moves focus to its entry, which keyboard users reach with Tab. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="field" onmousedown={handleFieldPress}><Icon icon="search" class="search-icon" /><div class="content" onfocusin={followStop} role={scope.scripted ? "toolbar" : undefined} aria-label={scope.scripted ? label : undefined} aria-describedby={scope.scripted && description !== undefined ? descriptionId : undefined} {@attach layOutChips((count) => { hiddenCount = count; }, (measureAgain) => { measure = measureAgain; })}>{@render children?.()}<input bind:this={entryRef} {...entryAttributes} class="ds query-input-entry" bind:value /></div>{#if hiddenLabel && hiddenCount > 0}<span class="hidden-count" aria-hidden="true">{hiddenLabel(hiddenCount)}</span>{/if}{#if clearLabel !== undefined}{#if clearHref !== undefined && !disabled}<!-- The tertiary icon button's own markup, as the scripted route draws it. --><a class="ds button tertiary clear" href={clearHref} aria-label={clearLabel} onclick={onclear}><span class="icon"><Icon icon="close" /></span></a>{:else}<!-- Inert until scripts run: without an address, only a script clears. --><Button type="button" class="clear" importance="tertiary" icon="close" aria-label={clearLabel} onclick={onclear} disabled={disabled || !scope.scripted} />{/if}{/if}</div>{#if scope.scripted && description !== undefined}<span id={descriptionId} hidden>{description}</span>{/if}{#if scope.scripted}<Suggestions {isOpen} {anchorName} {listboxId} {footerId} {readOptionId} {label} {options} {highlighted} {onoptionselect} {onhighlightchange} {loading} {emptyText} {footer} />{/if}<span role="status" class="assistive">{status}</span></div>

<!-- @component
The field a host places where people type text beside a set of structured
values: a leading search icon, a **QueryChips** group, the free-text entry, a
clear control and a list of suggestions. The free-text entry takes search
text and the first field of a clause; a chip's own **QueryChip.Entry** takes
the rest. Unlike **SearchInput**, which takes one piece of text, it holds
chips beside the text. Unlike **ComboboxInput**, whose chosen values are
tokens taken from one option set, its chips are clauses its host builds. It
knows nothing about queries: its host gives it the chips, the text and the
suggestions, takes its keys, and hears what is typed and chosen. Bind
`value`, the typed text.

It is private to the package: the query bar draws it, and no entry exports
it.

@throws With chips and no `hiddenLabel`.

@implements ds:global_dataviews.subcomponent.query_input
-->
