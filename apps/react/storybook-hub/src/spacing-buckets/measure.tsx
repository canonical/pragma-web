import { SwitchInput } from "@canonical/react-ds-global-form";
import type { Meta } from "@storybook/react-vite";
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
type Shape = {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: Kind;
  label?: string;
};
type Box = { left: number; top: number; right: number; bottom: number };
type BaselineGrid = Box & {
  scope: "row" | "frame";
  baseline: number;
  step: number;
};

const colors: Record<Kind, string> = {
  inset: "rgb(0 102 204 / 0.22)",
  gap: "rgb(204 102 0 / 0.3)",
  keyline: "rgb(204 0 102 / 0.9)",
  tick: "rgb(204 0 102 / 0.9)",
  guide: "rgb(204 0 102 / 0.45)",
};

const BandsContext = createContext(true);
const BucketGridContext = createContext(false);

export const bucketStory = {
  parameters: { layout: "fullscreen", spacingBucketBaseline: true },
  decorators: [
    (Story, { globals }) => (
      <BucketGridContext.Provider
        value={globals.spacingBucketBaseline === true}
      >
        <Story />
      </BucketGridContext.Provider>
    ),
  ],
} satisfies Pick<Meta, "parameters" | "decorators">;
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
 * text (a native field's value, a closed select's options, or hidden text).
 * The first text node is wrapped in a temporary span holding a zero-size
 * marker, so a flex parent still sees one item; both are removed at once and
 * the layout is the same before and after.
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
  const top = marker.getClientRects().length
    ? marker.getBoundingClientRect().top
    : undefined;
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

/** Whether `element` paints a box: hidden or collapsed parts are skipped. */
const isRendered = (element: Element): boolean =>
  element.getClientRects().length > 0 &&
  styleOf(element).visibility !== "hidden";

const intersect = (a: Box, b: Box): Box => ({
  left: Math.max(a.left, b.left),
  top: Math.max(a.top, b.top),
  right: Math.min(a.right, b.right),
  bottom: Math.min(a.bottom, b.bottom),
});

const hasArea = (box: Box): boolean =>
  box.right > box.left && box.bottom > box.top;

/** Keep the row grid outside embedded frames, which have their own origin. */
const cutOut = (box: Box, exclusion: Box): Box[] => {
  const cut = intersect(box, exclusion);
  if (!hasArea(cut)) return [box];
  return [
    { ...box, bottom: cut.top },
    { ...box, top: cut.bottom },
    { ...cut, left: box.left, right: cut.left },
    { ...cut, left: cut.right, right: box.right },
  ].filter(hasArea);
};

const gridMetrics = (reference: Element, dy = 0) => {
  if (!isRendered(reference)) return undefined;
  const baseline = baselineOf(reference);
  if (baseline === undefined) return undefined;
  // Resolve the length inside the reference's document and product tier.
  const unit = styleOf(reference)
    .getPropertyValue("--ds-spacing-baseline")
    .trim();
  const step = unit.endsWith("rem")
    ? Number(unit.slice(0, -3)) *
      px(styleOf(reference.ownerDocument.documentElement).fontSize)
    : unit.endsWith("px")
      ? Number(unit.slice(0, -2))
      : 0;
  return step > 1 ? { baseline: baseline + dy, step } : undefined;
};

const visibleFrame = (
  frame: HTMLIFrameElement,
  row: HTMLElement,
  origin: Box,
) => {
  const bounds = frame.getBoundingClientRect();
  const left = bounds.left + frame.clientLeft;
  const top = bounds.top + frame.clientTop;
  const viewport = {
    left,
    top,
    right: left + frame.clientWidth,
    bottom: top + frame.clientHeight,
  };
  const scrollport = clipOf(frame, row.parentElement?.parentElement ?? null);
  const clip = intersect(origin, viewport);
  return { top, clip: scrollport ? intersect(clip, scrollport) : clip };
};

const measureGrid = (
  row: HTMLElement,
  origin: DOMRect,
  reference: Element | null | undefined,
): BaselineGrid[] => {
  const frames = [...row.querySelectorAll("iframe")]
    .filter(isRendered)
    .map((frame) => ({ frame, ...visibleFrame(frame, row, origin) }))
    .filter(({ clip }) => hasArea(clip));
  const frameGrids = frames.flatMap(({ frame, top, clip }): BaselineGrid[] => {
    const selector =
      frame.closest<HTMLElement>("[data-peer]")?.dataset.gridReference;
    if (!selector) return [];
    for (const label of frame.contentDocument?.querySelectorAll(selector) ??
      []) {
      const metrics = gridMetrics(label, top);
      if (metrics) return [{ ...clip, ...metrics, scope: "frame" }];
    }
    return [];
  });
  const metrics = reference && gridMetrics(reference);
  if (!metrics) return frameGrids;
  const { left, top, right, bottom } = origin;
  const boxes = frames.reduce<Box[]>(
    (boxes, { clip }) => boxes.flatMap((box) => cutOut(box, clip)),
    [{ left, top, right, bottom }],
  );
  return [
    ...boxes.map((box): BaselineGrid => ({ ...box, ...metrics, scope: "row" })),
    ...frameGrids,
  ];
};

/**
 * The area where `element` can be seen, in page coordinates: its frame's
 * viewport, cut by every scrollport between it and `stop`.
 */
const clipOf = (
  element: Element,
  stop: Element | null,
  frame?: DOMRect,
): Box | undefined => {
  const dx = frame?.left ?? 0;
  const dy = frame?.top ?? 0;
  let clip: Box | undefined = frame;
  for (
    let node = element.parentElement;
    node && node !== stop;
    node = node.parentElement
  ) {
    const s = styleOf(node);
    if (s.overflowX === "visible" && s.overflowY === "visible") continue;
    const r = node.getBoundingClientRect();
    const left = r.left + node.clientLeft + dx;
    const top = r.top + node.clientTop + dy;
    const port = {
      left,
      top,
      right: left + node.clientWidth,
      bottom: top + node.clientHeight,
    };
    clip = clip ? intersect(clip, port) : port;
  }
  return clip;
};

/**
 * The rendered, measured parts of a peer, each with the offset that moves its
 * coordinates into the page (parts inside a `DesktopFrame` report them
 * relative to the frame) and the area its bands may cover.
 */
const targetsOf = (peer: HTMLElement, selector = peer.dataset.target) => {
  if (!selector)
    return [peer.firstElementChild]
      .filter((node): node is Element => !!node && isRendered(node))
      .map((element) => ({
        element,
        dx: 0,
        dy: 0,
        clip: clipOf(element, peer),
      }));
  const own = [...peer.querySelectorAll(selector)]
    .filter(isRendered)
    .map((element) => ({
      element,
      dx: 0,
      dy: 0,
      clip: clipOf(element, peer),
    }));
  const framed = [...peer.querySelectorAll("iframe")].flatMap((frame) => {
    const r = frame.getBoundingClientRect();
    return [...(frame.contentDocument?.querySelectorAll(selector) ?? [])]
      .filter(isRendered)
      .map((element) => ({
        element,
        dx: r.left,
        dy: r.top,
        clip: clipOf(element, null, r),
      }));
  });
  return [...own, ...framed];
};

/** Adds a shape cut to `clip`; a shape cut away entirely is dropped. */
const pushClipped = (shapes: Shape[], shape: Shape, clip?: Box): void => {
  if (!clip) {
    shapes.push(shape);
    return;
  }
  const cut = intersect(
    {
      left: shape.x,
      top: shape.y,
      right: shape.x + shape.w,
      bottom: shape.y + shape.h,
    },
    clip,
  );
  if (cut.right <= cut.left || cut.bottom <= cut.top) return;
  shapes.push({
    ...shape,
    x: cut.left,
    y: cut.top,
    w: cut.right - cut.left,
    h: cut.bottom - cut.top,
  });
};

/** Insets, gaps and keylines of one peer, in viewport coordinates. */
const measurePeer = (peer: HTMLElement): Shape[] => {
  const shapes: Shape[] = [];
  const measure = peer.dataset.measure ?? "block";
  // A box edge on the keyline, such as a select box's start.
  for (const { element, dx, dy, clip } of peer.dataset.edge
    ? targetsOf(peer, peer.dataset.edge)
    : []) {
    const r = element.getBoundingClientRect();
    const x = styleOf(element).direction === "rtl" ? r.right : r.left;
    pushClipped(
      shapes,
      { x: x - 0.5 + dx, y: r.top + dy, w: 1, h: r.height, kind: "keyline" },
      clip,
    );
  }
  for (const { element: target, dx, dy, clip } of targetsOf(peer)) {
    const add = (
      x: number,
      y: number,
      w: number,
      h: number,
      kind: Kind,
      label?: string,
    ) => pushClipped(shapes, { x: x + dx, y: y + dy, w, h, kind, label }, clip);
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
      // A target in a table cell: every row's edges and each cell's baseline.
      // A row whose cells share a baseline gets it as a guide; where they
      // differ, the header's baseline is drawn as a labelled reference.
      const cell = target.closest("td, th");
      const table = target.closest("table");
      if (cell && table) {
        const t = table.getBoundingClientRect();
        for (const tr of table.querySelectorAll("tr")) {
          const b = tr.getBoundingClientRect();
          add(t.left, b.top, t.width, 1, "guide");
          add(t.left, b.bottom - 1, t.width, 1, "guide");
          const bases = [...tr.children].flatMap((own) => {
            const base = baselineOf(own);
            if (base === undefined) return [];
            add(own.getBoundingClientRect().left, base - 0.5, 8, 1, "tick");
            return [base];
          });
          const [first] = bases;
          if (first === undefined) continue;
          const shared = bases.every((base) => Math.abs(base - first) < 0.5);
          add(
            t.left,
            first - 0.5,
            t.width,
            1,
            "guide",
            shared ? undefined : "header baseline (reference)",
          );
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
 * One bucket: its rule, why the peers share it, the measurement bands switch,
 * and one section per tier.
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
  const grid = useContext(BucketGridContext);
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [grids, setGrids] = useState<BaselineGrid[]>([]);
  useLayoutEffect(() => {
    const row = ref.current;
    if (!row || (!bands && !grid)) {
      setShapes([]);
      setGrids([]);
      return;
    }
    let watched: MutationObserver[] = [];
    const update = (): void => {
      const origin = row.getBoundingClientRect();
      const peers = [
        ...row.querySelectorAll<HTMLElement>(":scope > [data-peer]"),
      ];
      const next = bands ? peers.flatMap(measurePeer) : [];
      const reference = peers[0]?.firstElementChild;
      if (bands && reference) {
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
      setGrids(
        grid
          ? measureGrid(row, origin, reference).map((box) => ({
              ...box,
              left: box.left - origin.left,
              right: box.right - origin.left,
              top: box.top - origin.top,
              bottom: box.bottom - origin.top,
              baseline: box.baseline - origin.top,
            }))
          : [],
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
    const scrollport = row.parentElement;
    if (grid && scrollport) {
      observer.observe(scrollport);
      scrollport.addEventListener("scroll", schedule);
    }
    row.ownerDocument.fonts.addEventListener("loadingdone", schedule);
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
      // DesktopFrame clones stylesheets that can finish loading after the portal renders.
      doc.head.addEventListener("load", schedule, true);
      doc.fonts.addEventListener("loadingdone", schedule);
      return mutations;
    });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      scrollport?.removeEventListener("scroll", schedule);
      row.ownerDocument.fonts.removeEventListener("loadingdone", schedule);
      for (const mutations of watched) mutations.disconnect();
      for (const doc of docs) {
        doc.removeEventListener("scroll", schedule, true);
        doc.removeEventListener("transitionend", schedule, true);
        doc.head.removeEventListener("load", schedule, true);
        doc.fonts.removeEventListener("loadingdone", schedule);
      }
    };
  }, [bands, grid]);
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
        {grids.map(({ left, right, top, bottom, baseline, step, scope }) => {
          // Center the 1px stroke on the measured baseline.
          const phase = (((baseline - top - 0.5) % step) + step) % step;
          return (
            <span
              key={`${scope}-${left}-${top}`}
              data-baseline-grid={scope}
              aria-hidden="true"
              style={{
                position: "absolute",
                left,
                top,
                width: right - left,
                height: bottom - top,
                backgroundImage:
                  "linear-gradient(to bottom, rgb(221 75 135 / 0.24) 0 1px, transparent 1px)",
                backgroundSize: `100% ${step}px`,
                backgroundPosition: `0 ${phase}px`,
                backgroundRepeat: "repeat-y",
                pointerEvents: "none",
              }}
            />
          );
        })}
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
          >
            {s.label && (
              <small
                style={{
                  position: "absolute",
                  insetInlineStart: "calc(100% + 0.25rem)",
                  top: "-0.3125rem",
                  fontSize: "0.625rem",
                  lineHeight: 1,
                  whiteSpace: "nowrap",
                  color: colors.keyline,
                }}
              >
                {s.label}
              </small>
            )}
          </span>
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
  gridReference,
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
  /** Measured text in an embedded frame, which supplies the frame's grid. */
  readonly gridReference?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div
      data-peer=""
      data-measure={measure}
      data-target={target}
      data-edge={edge}
      data-grid-reference={gridReference}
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
