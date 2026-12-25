<script lang="ts">
  import { onDestroy } from "svelte";
  import { Icon } from "../../common/Icon/index.js";
  import { readRovingItem } from "../../common/Roving/index.js";
  import { chipsContext } from "../../group/QueryChips/index.js";
  import { useScripted } from "../../reactivity/index.js";
  import chipContext, { type ChipPart } from "./common/chipContext.js";
  import type { QueryChipProps } from "./types.js";
  import "@canonical/styles-dataviews/component/QueryChip/styles.css";

  const {
    children,
    id,
    label,
    severity,
    unity = "separated",
    disabled = false,
    onremove,
    removeHref,
    removeLabel,
    class: className,
    ...rest
  }: QueryChipProps = $props();

  const scope = useScripted();
  // A read-only chip's one toolbar item. An interactive chip's stays out of
  // the tab order: the host's Delete key is its keyboard path.
  const removeItem = readRovingItem(() =>
    id === undefined ? undefined : `${id}:remove`,
  );
  // svelte-ignore state_referenced_locally
  if (removeItem.roves && id === undefined) {
    throw new Error("QueryChip: `id` is required inside a roving toolbar.");
  }

  const [getHolder, , hasHolder] = chipsContext;
  const holder = hasHolder() ? getHolder() : undefined;
  // The list draws each chip as one of its items, and whatever holds the
  // list counts it.
  if (holder !== undefined) onDestroy(holder.hold());

  /**
   * The parts, in the order they registered. Kept outside the reactive
   * state, with a mark beside it that changes with it: a part takes itself
   * away as it is destroyed, where a read of the state answers what stood
   * before the drawing under way.
   */
  const held: ChipPart[] = [];
  let mark = $state.raw({});
  const listRegistered = (): readonly ChipPart[] => {
    void mark;
    return held;
  };
  // What follows is read from the parts each time it is asked, never kept: a
  // server keeps what it worked out once, and its parts register one by one
  // as it draws them.
  /**
   * The parts in the order they stand in the chip: a part created between
   * two others registers after both, and says where it stands once drawn.
   */
  const listParts = (): readonly ChipPart[] =>
    [...listRegistered()].sort(({ element: one }, { element: other }) => {
      if (one == null || other == null) return 0;
      return one.compareDocumentPosition(other) & 4 ? -1 : 1;
    });
  const findFirst = (): ChipPart | undefined =>
    listParts().find((part) => part.kind === "segment");
  const isRefused = $derived(severity === "error");
  const isFault = (part: ChipPart): boolean => part.invalid;

  const register = (part: ChipPart) => {
    if (part.interactive && !removeItem.roves) {
      throw new Error(
        "QueryChip: an interactive chip lives inside a roving toolbar.",
      );
    }
    if (part.interactive && label === undefined) {
      throw new Error(
        "QueryChip: `label` is required while a part is interactive.",
      );
    }
    // The first segment is the toolbar item the host lands on.
    const leads = held.find(({ kind }) => kind === "segment") ?? part;
    if (part.interactive && leads.kind === "segment" && !leads.interactive) {
      throw new Error(
        "QueryChip: the first Segment needs `onactivate` while a part is interactive.",
      );
    }
    held.push(part);
    mark = {};
    return () => {
      held.splice(held.indexOf(part), 1);
      mark = {};
    };
  };

  const [, setChip] = chipContext;
  setChip({
    get id() {
      return id;
    },
    get scripted() {
      return scope.scripted;
    },
    get disabled() {
      return disabled;
    },
    get refused() {
      return isRefused;
    },
    get first() {
      return findFirst();
    },
    get faultIds() {
      const first = findFirst();
      return listParts()
        .filter((part) => part !== first && isFault(part))
        .map((part) => part.descriptionId);
    },
    register,
  });

  const isPartFocusable = (): boolean =>
    scope.scripted && listRegistered().some((part) => part.interactive);
  // A reference speaks a description only from a control that takes focus.
  const isRemoveFocusable = $derived(
    removeLabel !== undefined &&
      !disabled &&
      (removeHref !== undefined || scope.scripted),
  );
  // While no part takes focus, as on a read-only chip or any chip before
  // scripts run, the remove control carries the refused chip's reason and
  // every fault, which no part can speak.
  const describeRemove = (): string | undefined => {
    if (isPartFocusable() || !isRemoveFocusable) return undefined;
    const first = findFirst();
    return (
      [
        ...(isRefused && first?.description ? [first] : []),
        ...listParts().filter(
          (part) => part.kind === "segment" && isFault(part),
        ),
      ]
        .filter((part, index, list) => list.indexOf(part) === index)
        .map((part) => part.descriptionId)
        .join(" ") || undefined
    );
  };
  // A plain-text segment's description is drawn here, after the last part,
  // so the clause reads whole before the reason. It is referenced by the
  // first segment, for a fault, while the parts take focus; by the remove
  // control, for the reason or a fault, while they do not.
  const listDescriptions = () => {
    const first = findFirst();
    return listParts()
      .filter(
        (part) =>
          part.kind === "segment" &&
          part.description &&
          !(scope.scripted && part.interactive),
      )
      .map((part) => ({
        id: part.descriptionId,
        text: part.description,
        isReferenced: isPartFocusable()
          ? !disabled && isFault(part)
          : isRemoveFocusable &&
            (isFault(part) || (isRefused && part === first)),
      }));
  };
  // Before scripts run the control is in the tab order as the browser has
  // it, and carries its id alone: a host hands a link's focus to its button.
  const removeControl = $derived(
    scope.scripted
      ? removeItem.attributes
      : { "data-control": removeItem.attributes["data-control"] },
  );
  const isRemoveLink = $derived(removeHref !== undefined && !disabled);
</script>

{#snippet removeIcon()}<Icon icon="close" />{/snippet}

{#snippet chip()}<span {...rest} {id} data-disabled={disabled ? "" : undefined} class={["ds query-chip", severity, unity, className]}><span class="body" role={isPartFocusable() ? "group" : undefined} aria-label={isPartFocusable() ? label : undefined}>{@render children()}{#each listDescriptions() as description (description.id)}{#if description.isReferenced}<span id={description.id} hidden>{description.text}</span>{:else}<span id={description.id} class="assistive">{description.text}</span>{/if}{/each}</span>{#if removeLabel !== undefined}{#if isRemoveLink}<a {...removeControl} class="remove" href={removeHref} aria-label={removeLabel} aria-describedby={describeRemove()} onclick={onremove}>{@render removeIcon()}</a>{:else}<!-- Inert until scripts run: without an address, only a script removes. --><button type="button" {...removeControl} class="remove" aria-label={removeLabel} aria-describedby={describeRemove()} disabled={disabled || !scope.scripted} onclick={onremove}>{@render removeIcon()}</button>{/if}{/if}</span>{/snippet}

{#if holder?.listed}<li>{@render chip()}</li>{:else}{@render chip()}{/if}

<!-- @component
A query chip shows one clause as a row of parts that are read together and
changed one at a time, such as a field, an operator and a value. Its parts
are its children: a **QueryChip.Segment** for each settled part, and at most
one **QueryChip.Entry** for the part being typed. Unlike **Chip**, whose
value is one piece of text and whose action is filtering or dismissal, each
part of a query chip can be chosen and changed on its own. It serves the
clauses of a query bar, the conditions of a saved view and the matchers of a
rule. It knows nothing about queries: its host composes the parts and hears
which one was activated. Inside a chips' list it draws itself as one of the
list's items.

It is private to the package: the query bar draws it, and no entry exports
it.

@throws Where an interactive chip stands outside a roving toolbar, or has no
`id` or `label`, and where its first segment cannot be activated while
another part can.

@implements ds:global_dataviews.component.query_chip
-->
