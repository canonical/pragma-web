<script lang="ts" module>
  /** How long the pointer or the focus rests before a tooltip opens or closes. */
  const DELAY_MS = 400;

  /** Closes the tooltip that is open, of every one on the page: one at a time. */
  let closeShown: (() => void) | undefined;
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { useScripted } from "../../reactivity/index.js";
  import placeTooltip, { type TooltipPlacement } from "./placeTooltip.js";
  import "@canonical/styles-ds-global/component/Tooltip/styles.css";

  const {
    message,
    children,
  }: {
    /** What the tooltip says of its target. */
    message: string;
    /** The target, which takes the tooltip's id as its `aria-describedby`. */
    children: Snippet<[id: string]>;
  } = $props();

  const id = $props.id();
  const scope = useScripted();

  let targetRef = $state<HTMLElement>();
  let tooltipRef = $state<HTMLElement>();
  let open = $state(false);
  let placement = $state.raw<TooltipPlacement>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** The pointer that last pressed the target: a tap must open nothing. */
  let pressedBy: string | null = null;

  const close = (): void => {
    set(false);
  };

  function set(next: boolean): void {
    clearTimeout(timer);
    timer = undefined;
    if (next === open) return;
    if (next) {
      closeShown?.();
      closeShown = close;
    } else if (closeShown === close) {
      closeShown = undefined;
    }
    open = next;
    placement = undefined;
  }

  /** Open or close after the delay: open at once while another is open. */
  const schedule = (next: boolean): void => {
    clearTimeout(timer);
    timer = undefined;
    if (next === open) return;
    if (next && closeShown !== undefined) {
      set(true);
      return;
    }
    timer = setTimeout(() => set(next), DELAY_MS);
  };

  const enter = (event: PointerEvent): void => {
    if (event.pointerType !== "touch") schedule(true);
  };
  const leave = (event: PointerEvent): void => {
    if (event.pointerType !== "touch") schedule(false);
  };
  const press = (event: PointerEvent): void => {
    pressedBy = event.pointerType;
  };
  // The focus comes with a tap too, which opens nothing.
  const focus = (): void => {
    if (pressedBy !== "touch") schedule(true);
  };
  const blur = (): void => {
    pressedBy = null;
    schedule(false);
  };

  // The message stands in the page's body, outside what clips or recolours
  // its target.
  const standInBody: Attachment<HTMLElement> = (node) => {
    node.ownerDocument.body.append(node);
    return () => node.remove();
  };

  // An open tooltip is measured where it is drawn, then placed; it follows
  // its target while the window scrolls or changes size, and Escape closes it.
  $effect(() => {
    if (!open || targetRef === undefined || tooltipRef === undefined) return;
    const target = targetRef;
    const tooltip = tooltipRef;
    const view = target.ownerDocument.defaultView;
    if (view === null) return;
    const place = (): void => {
      placement = placeTooltip(
        target.getBoundingClientRect(),
        tooltip.getBoundingClientRect(),
        view.innerWidth,
      );
    };
    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") close();
    };
    place();
    view.addEventListener("scroll", place, { capture: true, passive: true });
    view.addEventListener("resize", place);
    view.document.addEventListener("keydown", closeOnEscape);
    return () => {
      view.removeEventListener("scroll", place, { capture: true });
      view.removeEventListener("resize", place);
      view.document.removeEventListener("keydown", closeOnEscape);
    };
  });

  // A tooltip that leaves the page leaves no timer and no claim behind.
  $effect(() => () => {
    clearTimeout(timer);
    if (closeShown === close) closeShown = undefined;
  });

  const isOpen = $derived(open && placement !== undefined);
</script>

<span class="ds tooltip-area" role="presentation" onfocusin={focus} onfocusout={blur} onpointerdown={press} onpointerenter={enter} onpointerleave={leave}><span class="target" aria-describedby={id} bind:this={targetRef}>{@render children(id)}</span></span>{#if scope.scripted}<div {id} role="tooltip" class={["ds tooltip contrasted", isOpen ? placement?.side : undefined]} aria-hidden={!isOpen} style:top={open ? `${placement?.top ?? 0}px` : undefined} style:left={open ? `${placement?.left ?? 0}px` : undefined} style:--tooltip-arrow-offset-left={open ? `${placement?.arrow ?? 0}px` : undefined} onpointerenter={enter} onpointerleave={leave} bind:this={tooltipRef} {@attach standInBody}><span class="content"><span class="text">{message}</span></span></div>{/if}

<!-- @component
The markup of the design system's tooltip over the shared sheet: what
describes a target, shown a moment after the pointer or the keyboard's focus
rests on it, never by touch, and closed a moment after they leave, or at once
by Escape. A server's page has the target alone. The Svelte design system's
own tooltip reads another sheet.
-->
