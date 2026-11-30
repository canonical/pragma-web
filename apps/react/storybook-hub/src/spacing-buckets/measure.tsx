import { SwitchInput } from "@canonical/react-ds-global-form";
import {
  type CSSProperties,
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

export const tiers = [
  { tier: "site", label: "Sites" },
  { tier: "docs", label: "Documentation" },
  { tier: "app", label: "Applications" },
] as const;
export type Tier = (typeof tiers)[number]["tier"];

type Kind = "inset" | "gap" | "keyline" | "tick" | "guide";
type Shape = { x: number; y: number; w: number; h: number; kind: Kind };

const colors: Record<Kind, string> = {
  inset: "rgb(0 102 204 / 0.22)",
  gap: "rgb(204 102 0 / 0.3)",
  keyline: "rgb(204 0 102 / 0.9)",
  tick: "rgb(204 0 102 / 0.9)",
  guide: "rgb(204 0 102 / 0.45)",
};

const BandsContext = createContext(true);
const px = (value: string): number => Number.parseFloat(value) || 0;
const styleOf = (element: Element): CSSStyleDeclaration =>
  (element.ownerDocument.defaultView ?? window).getComputedStyle(element);

const firstText = (element: Element): Node | undefined => {
  const walker = element.ownerDocument.createTreeWalker(element, 4);
  for (let node = walker.nextNode(); node; node = walker.nextNode())
    if (node.textContent?.trim()) return node;
  return undefined;
};

/**
 * The text baseline of `element`, or undefined when it holds no measurable
 * text (a native field's value, or a closed select's options). The first text
 * node is wrapped in a temporary span holding a zero-size marker, so a flex
 * parent still sees one item; both are removed at once and the layout is the
 * same before and after.
 */
const baselineOf = (element: Element): number | undefined => {
  const text = firstText(element);
  if (!text?.parentNode || text.parentElement?.closest("select, textarea"))
    return undefined;
  const doc = element.ownerDocument;
  const wrapper = doc.createElement("span");
  const marker = doc.createElement("span");
  marker.style.cssText = "display:inline-block;inline-size:0;block-size:0";
  text.parentNode.insertBefore(wrapper, text);
  wrapper.append(text, marker);
  const top = marker.getBoundingClientRect().top;
  wrapper.replaceWith(text);
  return top;
};

/** The inline start of the first line of text in `element`. */
const textStart = (element: Element): number | undefined => {
  const text = firstText(element);
  if (!text) return undefined;
  const range = element.ownerDocument.createRange();
  range.selectNodeContents(text);
  const rect = range.getClientRects()[0];
  if (!rect) return undefined;
  return styleOf(element).direction === "rtl" ? rect.right : rect.left;
};

/**
 * The measured parts of a peer, each with the offset that moves its
 * coordinates into the page: parts inside a `DesktopFrame` report them
 * relative to the frame.
 */
const targetsOf = (peer: HTMLElement, selector = peer.dataset.target) => {
  if (!selector)
    return [peer.firstElementChild]
      .filter((node): node is Element => !!node)
      .map((element) => ({ element, dx: 0, dy: 0 }));
  const own = [...peer.querySelectorAll(selector)].map((element) => ({
    element,
    dx: 0,
    dy: 0,
  }));
  const framed = [...peer.querySelectorAll("iframe")].flatMap((frame) => {
    const r = frame.getBoundingClientRect();
    return [...(frame.contentDocument?.querySelectorAll(selector) ?? [])].map(
      (element) => ({ element, dx: r.left, dy: r.top }),
    );
  });
  return [...own, ...framed];
};

/** Insets, gaps and keylines of one peer, in viewport coordinates. */
const measurePeer = (peer: HTMLElement): Shape[] => {
  const shapes: Shape[] = [];
  const measure = peer.dataset.measure ?? "block";
  // A box edge on the keyline, such as a select box's start.
  for (const { element, dx, dy } of peer.dataset.edge
    ? targetsOf(peer, peer.dataset.edge)
    : []) {
    const r = element.getBoundingClientRect();
    const x = styleOf(element).direction === "rtl" ? r.right : r.left;
    shapes.push({
      x: x - 0.5 + dx,
      y: r.top + dy,
      w: 1,
      h: r.height,
      kind: "keyline",
    });
  }
  for (const { element: target, dx, dy } of targetsOf(peer)) {
    const add = (x: number, y: number, w: number, h: number, kind: Kind) =>
      shapes.push({ x: x + dx, y: y + dy, w, h, kind });
    const r = target.getBoundingClientRect();
    if (/block|inline/.test(measure)) {
      const s = styleOf(target);
      const [t, b, l, e] = [
        s.paddingTop,
        s.paddingBottom,
        s.paddingLeft,
        s.paddingRight,
      ].map(px) as [number, number, number, number];
      if (measure.includes("block")) {
        add(r.left, r.top, r.width, t, "inset");
        add(r.left, r.bottom - b, r.width, b, "inset");
        add(r.left, r.bottom, r.width, px(s.marginBottom), "gap");
        const base = baselineOf(target);
        if (base !== undefined) add(r.left - 4, base - 0.5, 8, 1, "tick");
      }
      if (measure.includes("inline")) {
        add(r.left, r.top + t, l, r.height - t - b, "inset");
        add(r.right - e, r.top + t, e, r.height - t - b, "inset");
      }
    }
    if (measure.includes("gaps")) {
      // Block gaps run between margin boxes, so a text's own grid
      // compensation is not read as a gap.
      const kids = [...target.children].map((kid) => {
        const rect = kid.getBoundingClientRect();
        const s = styleOf(kid);
        return {
          rect,
          top: rect.top - px(s.marginTop),
          bottom: rect.bottom + px(s.marginBottom),
        };
      });
      kids.slice(1).forEach(({ rect: next, top }, i) => {
        const { rect: prev, bottom } = kids[i] as (typeof kids)[number];
        if (next.top >= prev.bottom - 0.5)
          add(prev.left, bottom, prev.width, top - bottom, "gap");
        else {
          const start = Math.min(prev.right, next.right);
          const end = Math.max(prev.left, next.left);
          add(start, prev.top, end - start, prev.height, "gap");
        }
      });
    }
    if (measure.includes("keyline")) {
      const x = textStart(target);
      if (x !== undefined) add(x - 0.5, r.top, 1, r.height, "keyline");
    }
    if (measure.includes("fit")) {
      // A target in a table cell: every row's edges, the row's shared
      // baseline with each cell's own, and the clearance to its cell's edges.
      const cell = target.closest("td, th");
      const row = cell?.parentElement;
      const table = target.closest("table");
      if (cell && row && table) {
        const t = table.getBoundingClientRect();
        for (const tr of table.querySelectorAll("tr")) {
          const b = tr.getBoundingClientRect();
          add(t.left, b.top, t.width, 1, "guide");
          add(t.left, b.bottom - 1, t.width, 1, "guide");
        }
        const shared = baselineOf(row);
        if (shared !== undefined)
          add(t.left, shared - 0.5, t.width, 1, "guide");
        for (const own of row.children) {
          const base = baselineOf(own);
          const box = own.getBoundingClientRect();
          if (base !== undefined) add(box.left, base - 0.5, 8, 1, "tick");
        }
        const c = cell.getBoundingClientRect();
        add(r.left, c.top, r.width, r.top - c.top, "gap");
        add(r.left, r.bottom, r.width, c.bottom - r.bottom, "gap");
      }
    }
  }
  return shapes;
};

/**
 * One bucket: its rule, why the peers share it, the measurement band switch
 * (on by default) and one section per tier. Bands are an overlay: switching
 * them off leaves every measured geometry where it was.
 */
export function BucketPage({
  rule,
  why,
  children,
}: {
  readonly rule: ReactNode;
  readonly why: ReactNode;
  readonly children: (tier: Tier) => ReactNode;
}): ReactElement {
  const [bands, setBands] = useState(true);
  const switchId = useId();
  return (
    <BandsContext.Provider value={bands}>
      <main
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr)",
          gap: "var(--ds-spacing-group)",
          padding:
            "var(--ds-spacing-inset-surface-standard-block) var(--ds-spacing-inset-surface-standard-inline)",
        }}
      >
        <header>
          <p>
            <strong>{rule}</strong>
          </p>
          <p>{why}</p>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "var(--ds-spacing-mark)",
            }}
          >
            <SwitchInput
              id={switchId}
              checked={bands}
              onChange={(event) => setBands(event.currentTarget.checked)}
            />
            <label htmlFor={switchId}>Measurement bands</label>
          </div>
        </header>
        {tiers.map(({ tier, label }) => (
          <section key={tier} className={tier} aria-label={label}>
            <h2>{label}</h2>
            {children(tier)}
          </section>
        ))}
      </main>
    </BandsContext.Provider>
  );
}

/**
 * A natural-width, horizontally scrolling row of peers. The first peer is the
 * reference: its start, baseline and occupied end (its box plus the grid
 * compensation beneath it) are drawn across the row. Blue bands are insets,
 * orange bands gaps and grid compensation, pink lines guides and keylines.
 */
export function Row({
  children,
  style,
}: {
  readonly children: ReactNode;
  readonly style?: CSSProperties;
}): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const bands = useContext(BandsContext);
  const [shapes, setShapes] = useState<Shape[]>([]);
  useLayoutEffect(() => {
    const row = ref.current;
    if (!row || !bands) {
      setShapes([]);
      return;
    }
    let watched: MutationObserver[] = [];
    const update = (): void => {
      const origin = row.getBoundingClientRect();
      const peers = [
        ...row.querySelectorAll<HTMLElement>(":scope > [data-peer]"),
      ];
      const next = peers.flatMap(measurePeer);
      const reference = peers[0]?.firstElementChild;
      if (reference) {
        const r = reference.getBoundingClientRect();
        const base = baselineOf(reference);
        next.push(
          { x: r.left, y: origin.top, w: 1, h: origin.height, kind: "guide" },
          {
            x: origin.left,
            y: r.bottom + px(styleOf(reference).marginBottom),
            w: origin.width,
            h: 1,
            kind: "guide",
          },
        );
        if (base !== undefined)
          next.push({
            x: origin.left,
            y: base,
            w: origin.width,
            h: 1,
            kind: "guide",
          });
      }
      setShapes(
        next.map((s) => ({ ...s, x: s.x - origin.left, y: s.y - origin.top })),
      );
      // Measuring inserts and removes baseline markers; those are not moves.
      for (const observer of watched) observer.takeRecords();
    };
    update();
    let frame = 0;
    const schedule = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(row);
    // Content in a frame can move, scroll or hide without resizing the row.
    const docs = [...row.querySelectorAll("iframe")].flatMap((iframe) =>
      iframe.contentDocument ? [iframe.contentDocument] : [],
    );
    watched = docs.map((doc) => {
      const mutations = new MutationObserver(schedule);
      mutations.observe(doc, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      });
      doc.addEventListener("scroll", schedule, true);
      doc.addEventListener("transitionend", schedule, true);
      return mutations;
    });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      for (const mutations of watched) mutations.disconnect();
      for (const doc of docs) {
        doc.removeEventListener("scroll", schedule, true);
        doc.removeEventListener("transitionend", schedule, true);
      }
    };
  }, [bands]);
  return (
    <div
      style={{
        overflowX: "auto",
        paddingBlock: "var(--ds-spacing-item-block)",
      }}
    >
      <div
        ref={ref}
        style={{
          position: "relative",
          display: "flex",
          alignItems: "flex-start",
          gap: "var(--ds-spacing-group)",
          inlineSize: "max-content",
          ...style,
        }}
      >
        {children}
        {shapes.map((s, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: overlay shapes have no identity beyond their order.
            key={i}
            aria-hidden="true"
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              transform: `translate(${s.x}px, ${s.y}px)`,
              width: Math.max(s.w, 0),
              height: Math.max(s.h, 0),
              background: colors[s.kind],
              pointerEvents: "none",
            }}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * One peer in a row, named beneath. `measure` picks what its bands show: the
 * block or inline insets, the gaps between its children, or its keyline;
 * `target` selects the measured parts inside the peer when they are not its
 * first element, and `edge` the boxes whose start edge is drawn as a keyline.
 */
export function Peer({
  name,
  measure = "block",
  target,
  edge,
  children,
}: {
  readonly name: string;
  readonly measure?:
    | "block"
    | "block fit"
    | "inline"
    | "gaps"
    | "keyline"
    | "block inline gaps";
  readonly target?: string;
  readonly edge?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div
      data-peer=""
      data-measure={measure}
      data-target={target}
      data-edge={edge}
      style={{
        display: "grid",
        justifyItems: "start",
        alignContent: "start",
        gap: "var(--ds-spacing-item-block)",
      }}
    >
      {children}
      <small style={{ maxInlineSize: "20rem" }}>{name}</small>
    </div>
  );
}

/**
 * Renders `children` in a frame 40rem wide, so a component that switches to
 * its mobile layout below a viewport width (SideNavigation's full-screen
 * menu) keeps its desktop layout in a narrow story. The frame clones the
 * page's stylesheets and theme classes and carries the tier and direction.
 * Its block size is fixed, because a desktop rail fills its viewport's height.
 */
export function DesktopFrame({
  title,
  className,
  dir,
  blockSize = "20rem",
  children,
}: {
  readonly title: string;
  readonly className: string;
  readonly dir?: "ltr" | "rtl";
  readonly blockSize?: string;
  readonly children: ReactNode;
}): ReactElement {
  const ref = useRef<HTMLIFrameElement>(null);
  const [body, setBody] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const doc = ref.current?.contentDocument;
    if (!doc) return;
    for (const sheet of document.head.querySelectorAll(
      'style, link[rel="stylesheet"]',
    ))
      doc.head.append(sheet.cloneNode(true));
    doc.documentElement.className = document.documentElement.className;
    doc.body.className = document.body.className;
    doc.body.style.margin = "0";
    setBody(doc.body);
  }, []);
  return (
    <>
      <iframe
        ref={ref}
        title={title}
        style={{ display: "block", border: 0, inlineSize: "40rem", blockSize }}
      />
      {body &&
        createPortal(
          <div className={className} dir={dir}>
            {children}
          </div>,
          body,
        )}
    </>
  );
}
