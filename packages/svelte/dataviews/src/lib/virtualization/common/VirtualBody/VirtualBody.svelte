<script lang="ts">
  import { assertInvariant } from "@canonical/dataviews-core/bindings";
  import { createVirtualRows } from "@canonical/dataviews-core/virtualization";
  import { createRawSnippet, untrack } from "svelte";
  import type { Attachment } from "svelte/attachments";
  import { readChannel } from "../../../reactivity/index.js";
  import type { VirtualBodyProps } from "../../types.js";

  const {
    entries,
    row,
    model,
    tracks,
    estimatedRowHeight,
    scripted,
  }: VirtualBodyProps = $props();

  // One set of rows for one table and one estimate.
  const rows = $derived(
    createVirtualRows({
      estimatedRowHeight,
      canMeasure: typeof ResizeObserver !== "undefined",
    }),
  );
  // For a server's one pass, and for the first drawing: no effect has run
  // yet as either is drawn.
  untrack(() => rows.setEntries(entries));
  // Hands the rows the entries each time either changes, before they are
  // drawn: setting the same entries again does nothing.
  $effect.pre(() => {
    const { setEntries } = rows;
    const next = entries;
    untrack(() => setEntries(next));
  });

  /** Counts the drawings asked for by the rows themselves. */
  let asked = $state(0);
  /**
   * Whether a server's rows may stand where the body is drawn. Taken for
   * granted, as a server must, until the place is seen without one.
   */
  let mayBeServed = true;
  // An element that draws nothing, just before the body: Svelte hands it over
  // as it is reached, the server's own while hydrating, so before any row is
  // drawn the body after it is seen with its rows, or empty.
  const lookAhead = createRawSnippet(() => ({
    render: () => "<template></template>",
    setup: (element) => {
      mayBeServed = element.nextElementSibling?.childElementCount !== 0;
    },
  }));
  /** Whether this drawing need not match a server's page of every row. */
  const isFree = (): boolean => scripted || !mayBeServed;
  // A server, and the first drawing over its page, draw every row.
  const mounted = $derived.by(() => {
    void asked;
    return isFree() ? readChannel(rows) : rows.readAll();
  });

  let bodyRef = $state<HTMLTableSectionElement>();
  /** The table, which is the viewport that scrolls. */
  const readViewport = (body: HTMLTableSectionElement): HTMLElement =>
    assertInvariant(body.parentElement, "a table over the body");
  /** The entry id of every row on the page. */
  const elements = new Map<Element, string>();
  let observer: ResizeObserver | null = null;

  /**
   * Place the viewport among the rows. The header sticks to the viewport's
   * top and the rows show beneath it: the entries in view start where the
   * scroll does, in a viewport one header shorter.
   */
  const place = (body: HTMLTableSectionElement): void => {
    const { scrollTop, clientHeight } = readViewport(body);
    rows.place(scrollTop, clientHeight - body.offsetTop);
  };

  // Follows the viewport while the body is on the page: its scroll, its size
  // and the heights of the rows mounted. Only other rows, which another
  // estimate brings, start it again.
  $effect(() => {
    const body = bodyRef;
    const held = rows;
    if (body === undefined) return;
    return untrack(() => {
      const viewport = readViewport(body);
      const follow = (): void => place(body);
      const resizes =
        typeof ResizeObserver === "undefined"
          ? null
          : new ResizeObserver((records) => {
              const sizes: [string, number][] = [];
              let rowWidth: number | null = null;
              for (const record of records) {
                const id = elements.get(record.target);
                // A record without a box reports nothing to measure.
                const box = record.borderBoxSize.at(0);
                if (id !== undefined && box !== undefined) {
                  sizes.push([id, box.blockSize]);
                  rowWidth = box.inlineSize;
                }
              }
              const start = held.measure(sizes, rowWidth);
              if (start !== null) viewport.scrollTop = start;
              // The viewport's own size may be what was reported.
              follow();
            });
      observer = resizes;
      resizes?.observe(viewport);
      // The rows are on the page before their body's effects run.
      for (const element of elements.keys()) resizes?.observe(element);
      follow();
      viewport.addEventListener("scroll", follow);
      return () => {
        viewport.removeEventListener("scroll", follow);
        resizes?.disconnect();
        observer = null;
      };
    });
  });

  // Tells the rows of each drawing, after it: what was drawn, the records it
  // showed and the column tracks. Where they then hold another answer, it is
  // drawn before the browser paints.
  $effect(() => {
    const drawing = { drawn: mounted, model, tracks };
    const held = rows;
    const body = bodyRef;
    untrack(() => {
      const start = held.settle(drawing);
      if (start !== null && body !== undefined) {
        readViewport(body).scrollTop = start;
        place(body);
      }
      if (isFree() && held.get() !== drawing.drawn) asked += 1;
    });
  });

  /** One attachment for each entry, kept while its row is on the page. */
  const attachments = new Map<string, Attachment<HTMLTableRowElement>>();
  const readAttachment = (id: string): Attachment<HTMLTableRowElement> => {
    const known = attachments.get(id);
    if (known !== undefined) return known;
    const attach: Attachment<HTMLTableRowElement> = (node) => {
      attachments.set(id, attach);
      elements.set(node, id);
      const detach = rows.attach(id);
      observer?.observe(node);
      // A row can hold the focus before it is attached: a control focused
      // before scripts ran, or a row that other rows mount again.
      const tree = node.getRootNode() as Document | ShadowRoot;
      if (node.contains(tree.activeElement)) rows.retain(id);
      return () => {
        observer?.unobserve(node);
        elements.delete(node);
        detach();
        attachments.delete(id);
      };
    };
    return attach;
  };

  /** Keep the row that the focus enters mounted. */
  const retain = (
    event: FocusEvent & { currentTarget: HTMLTableSectionElement },
  ): void => {
    // The body's own row: the ancestor whose parent is the body, never a row
    // of a table inside a cell.
    let node = event.target as Element | null;
    while (node !== null && node.parentElement !== event.currentTarget) {
      node = node.parentElement;
    }
    const id = node === null ? undefined : elements.get(node);
    if (id !== undefined) rows.retain(id);
  };
  /**
   * Let the row go as the focus leaves the body. Focus that leaves the window
   * has not left the body, and the row waits for its return.
   */
  const release = (
    event: FocusEvent & { currentTarget: HTMLTableSectionElement },
  ): void => {
    const body = event.currentTarget;
    const to = event.relatedTarget;
    if (
      !(to instanceof Node && body.contains(to)) &&
      body.ownerDocument.hasFocus()
    ) {
      rows.retain(null);
    }
  };
</script>

{@render lookAhead()}<tbody bind:this={bodyRef} class="ds data-table-body" aria-busy={mounted.measuring} style:padding-block-start={mounted.before === 0 ? undefined : `${mounted.before}px`} style:padding-block-end={mounted.after === 0 ? undefined : `${mounted.after}px`} onfocusin={retain} onfocusout={release}>{#each mounted.rows as { entry, gap } (entry.id)}{@render row(entry, { attach: readAttachment(entry.id), position: entry.index, gap })}{/each}</tbody>

<!-- @component
A table body that mounts only the rows near the table's viewport, each where
the core places it, and measures the ones it mounts. The row that holds the
focus stays mounted. A server, and the first drawing over its page, draw
every row.
-->
