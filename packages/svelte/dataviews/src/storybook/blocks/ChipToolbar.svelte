<script lang="ts">
  import type { Snippet } from "svelte";
  import { rovingContext } from "../../lib/common/Roving/index.js";
  import { ROW } from "./constants.js";

  const {
    initial,
    children,
  }: {
    /** The control that holds the tab stop as the story starts. */
    initial: string;
    /** The chips. */
    children: Snippet;
  } = $props();

  // svelte-ignore state_referenced_locally
  let activeItem = $state(initial);
  const [, setRoving] = rovingContext;
  setRoving({
    get activeItem() {
      return activeItem;
    },
  });

  /** Whether an arrow key should move the caret of an input, not the stop. */
  const isCaretMove = (event: KeyboardEvent): boolean => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return false;
    return event.key === "ArrowLeft"
      ? (target.selectionStart ?? 0) > 0
      : (target.selectionEnd ?? 0) < target.value.length;
  };

  const moveStop = (toolbar: HTMLElement, event: KeyboardEvent): void => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step === undefined || isCaretMove(event)) return;
    event.preventDefault();
    const controls = [
      ...toolbar.querySelectorAll<HTMLElement>(
        "[data-control]:not(.remove, :disabled)",
      ),
    ];
    const at = controls.findIndex(
      ({ dataset }) => dataset["control"] === activeItem,
    );
    const next = controls.at((at + step) % controls.length);
    activeItem = next?.dataset["control"] ?? initial;
    next?.focus();
  };

  /** Hear the arrow keys of the controls inside: the toolbar takes no focus. */
  const followArrows = (toolbar: HTMLElement) => {
    const handleKeyDown = (event: KeyboardEvent) => moveStop(toolbar, event);
    toolbar.addEventListener("keydown", handleKeyDown);
    return () => toolbar.removeEventListener("keydown", handleKeyDown);
  };
</script>

<div role="toolbar" aria-label="Query" style={ROW} {@attach followArrows}>{@render children()}</div>

<!-- @component
Hosts its chips in one roving toolbar, as a query input does: the arrow keys
move the tab stop, and focus, over the controls its chips name.
-->
