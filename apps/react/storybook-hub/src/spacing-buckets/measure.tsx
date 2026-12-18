import type { Meta } from "@storybook/react-vite";
import {
  type CSSProperties,
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import "./comparison.css";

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
  scope: "row" | "frame" | "frame-guide";
  baseline: number;
  step: number;
};

const BucketContext = createContext({
  tier: "app" as Tier | "all",
  bands: true,
  grid: false,
  scheme: "system",
  density: "comfortable",
});

export const bucketStory = {
  parameters: { layout: "fullscreen", spacingBucketBaseline: true },
  decorators: [
    (Story, { globals }) => {
      const currentTier = tiers.find(({ tier }) => tier === globals.context);
      const settings = {
        tier:
          globals.spacingBucketAllTiers === true
            ? ("all" as const)
            : (currentTier?.tier ?? "app"),
        bands: globals.spacingBucketBands !== false,
        grid: globals.spacingBucketBaseline === true,
        scheme: globals.scheme ?? "system",
        density: globals.density ?? "comfortable",
      };
      return (
        <BucketContext.Provider value={settings}>
          <Story />
        </BucketContext.Provider>
      );
    },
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

const inlineEdges = (element: Element): number[] => {
  const rect = element.getBoundingClientRect();
  const style = styleOf(element);
  return style.direction === "rtl"
    ? [
        rect.right,
        rect.right - px(style.borderRightWidth) - px(style.paddingRight),
      ]
    : [
        rect.left,
        rect.left + px(style.borderLeftWidth) + px(style.paddingLeft),
      ];
};

/** Measures the CSS alignment baseline exposed by the native control. */
const nativeBaselineOf = (
  element: Element,
  box: DOMRect,
): number | undefined => {
  if (!element.matches('input:not([type="range"]), select')) return undefined;
  const doc = element.ownerDocument;
  const rig = doc.createElement("span");
  rig.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap";
  const clone = element.cloneNode(true) as HTMLInputElement | HTMLSelectElement;
  clone.removeAttribute("id");
  clone.removeAttribute("name");
  clone.tabIndex = -1;
  const style = styleOf(element);
  Object.assign(clone.style, {
    display: "inline-block",
    position: "static",
    verticalAlign: "baseline",
    font: style.font,
    lineHeight: style.lineHeight,
    boxSizing: "border-box",
    appearance: style.appearance,
    padding: style.padding,
    borderWidth: style.borderWidth,
    borderStyle: style.borderStyle,
    margin: "0",
    inlineSize: `${box.width}px`,
    blockSize: `${box.height}px`,
    minInlineSize: "0",
    maxInlineSize: "none",
  });
  const marker = doc.createElement("span");
  marker.style.cssText = "display:inline-block;inline-size:0;block-size:0";
  rig.append(clone, marker);
  element.parentElement?.append(rig);
  const measured = clone.getBoundingClientRect();
  const baseline = marker.getBoundingClientRect().top;
  rig.remove();
  if (
    Math.abs(box.width - measured.width) > 0.02 ||
    Math.abs(box.height - measured.height) > 0.02
  )
    return undefined;
  return box.top + baseline - measured.top;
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

const gridStep = (reference: Element): number => {
  // Resolve the length inside the reference's document and product tier.
  const unit = styleOf(reference)
    .getPropertyValue("--ds-spacing-baseline")
    .trim();
  return unit.endsWith("rem")
    ? Number(unit.slice(0, -3)) *
        px(styleOf(reference.ownerDocument.documentElement).fontSize)
    : unit.endsWith("px")
      ? Number(unit.slice(0, -2))
      : 0;
};

const gridMetrics = (reference: Element, dy = 0) => {
  if (!isRendered(reference)) return undefined;
  const baseline = baselineOf(reference);
  if (baseline === undefined) return undefined;
  const step = gridStep(reference);
  return step > 1 ? { baseline: baseline + dy, step } : undefined;
};

const clientBox = (element: Element, dx = 0, dy = 0): Box => {
  const bounds = element.getBoundingClientRect();
  const left = bounds.left + element.clientLeft + dx;
  const top = bounds.top + element.clientTop + dy;
  return {
    left,
    top,
    right: left + element.clientWidth,
    bottom: top + element.clientHeight,
  };
};

const visibleFrame = (frame: Element, row: Element, origin: Box) => {
  const viewport = clientBox(frame);
  const scrollport = clipOf(frame, row.parentElement?.parentElement ?? null);
  const clip = intersect(origin, viewport);
  return {
    top: viewport.top,
    clip: scrollport ? intersect(clip, scrollport) : clip,
  };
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
    if (selector) {
      for (const label of frame.contentDocument?.querySelectorAll(selector) ??
        []) {
        const metrics = gridMetrics(label, top);
        if (metrics) return [{ ...clip, ...metrics, scope: "frame" }];
      }
    }
    // A frame with no measured baseline uses its own viewport origin.
    const step = gridStep(
      frame.contentDocument?.body?.firstElementChild ?? row,
    );
    return step > 1
      ? [{ ...clip, step, baseline: top, scope: "frame-guide" }]
      : [];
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

const gridOutsideCaptions = (
  row: HTMLElement,
  origin: DOMRect,
  grids: BaselineGrid[],
  rowTops: number[],
): BaselineGrid[] => {
  const captions = [
    ...row.querySelectorAll(":scope > [data-peer] > small"),
  ].map((caption) => caption.getBoundingClientRect());
  return grids.flatMap((grid) =>
    rowTops.flatMap((top, index) => {
      const band = intersect(grid, {
        left: origin.left,
        right: origin.right,
        top: origin.top + top,
        bottom: origin.top + (rowTops[index + 1] ?? origin.height),
      });
      const visible = captions.reduce<Box[]>(
        (boxes, caption) => boxes.flatMap((box) => cutOut(box, caption)),
        hasArea(band) ? [band] : [],
      );
      return visible.map(
        (box): BaselineGrid => ({
          scope: grid.scope,
          step: grid.step,
          left: box.left - origin.left,
          right: box.right - origin.left,
          top: box.top - origin.top,
          bottom: box.bottom - origin.top,
          baseline: grid.baseline - origin.top + top,
        }),
      );
    }),
  );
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
  let clip: Box | undefined = frame;
  for (
    let node = element.parentElement;
    node && node !== stop;
    node = node.parentElement
  ) {
    const s = styleOf(node);
    if (s.overflowX === "visible" && s.overflowY === "visible") continue;
    const port = clientBox(node, frame?.left, frame?.top);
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
  const first = peer.firstElementChild;
  const own = selector
    ? [...peer.querySelectorAll(selector)]
    : first
      ? [first]
      : [];
  const targets = own.filter(isRendered).map((element) => ({
    element,
    dx: 0,
    dy: 0,
    clip: clipOf(element, peer),
  }));
  if (!selector) return targets;
  for (const frame of peer.querySelectorAll("iframe")) {
    const bounds = frame.getBoundingClientRect();
    const port = clipOf(frame, peer);
    for (const element of frame.contentDocument?.querySelectorAll(selector) ??
      []) {
      if (!isRendered(element)) continue;
      const clip = clipOf(element, null, bounds);
      targets.push({
        element,
        dx: bounds.left,
        dy: bounds.top,
        clip: port && clip ? intersect(port, clip) : clip,
      });
    }
  }
  return targets;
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
  if (measure === "none") return shapes;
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
        if (peer.parentElement?.dataset.layout === "control" && (t || b)) {
          add(r.left - 4, r.top - 0.5, 8, 1, "tick");
          add(r.left - 4, r.bottom + px(s.marginBottom) - 0.5, 8, 1, "tick");
        }
        const base = baselineOf(target) ?? nativeBaselineOf(target, r);
        if (base !== undefined) add(r.left - 4, base - 0.5, 8, 1, "tick");
      }
      if (measure.includes("inline")) {
        const left = r.left + px(s.borderLeftWidth);
        const right = r.right - px(s.borderRightWidth);
        add(left, r.top + t, l, r.height - t - b, "inset");
        add(right - e, r.top + t, e, r.height - t - b, "inset");
        if (peer.dataset.axis === "inline") {
          const edges = inlineEdges(target);
          const label = textStart(target);
          if (
            label !== undefined &&
            Math.abs(label - (edges[1] ?? label)) > 0.5
          )
            edges.push(label);
          for (const x of edges) add(x - 0.5, r.top, 1, r.height, "keyline");
        }
      }
    }
    if (measure.includes("gaps") || measure === "mark gap") {
      // Block gaps run between margin boxes, so a text's own grid
      // compensation is not read as a gap.
      const kids = [...target.children].filter(isRendered).map((kid) => {
        const rect = kid.getBoundingClientRect();
        const s = styleOf(kid);
        return {
          element: kid,
          rect,
          top: rect.top - px(s.marginTop),
          bottom: rect.bottom + px(s.marginBottom),
        };
      });
      kids.slice(1).forEach(({ element, rect: next, top }, i) => {
        const { rect: prev, bottom } = kids[i] as (typeof kids)[number];
        const block =
          peer.dataset.axis === "block" ||
          (peer.dataset.axis !== "inline" && next.top >= prev.bottom - 0.5);
        if (block) {
          const gap = top - bottom;
          if (gap > 0.5) add(prev.left, bottom, prev.width, gap, "gap");
          else if (peer.dataset.axis === "block" && gap >= -0.5)
            add(prev.left, bottom - 0.5, prev.width, 1, "keyline");
        } else {
          const start = Math.min(prev.right, next.right);
          const end = Math.max(prev.left, next.left);
          add(start, prev.top, end - start, prev.height, "gap");
          if (end > start && peer.dataset.axis === "inline") {
            const height = Math.min(12, prev.height, next.height);
            const y = prev.top + (prev.height - height) / 2;
            add(start - 0.5, y, 1, height, "keyline");
            add(end - 0.5, y, 1, height, "keyline");
            if (measure === "mark gap") {
              const baseline = baselineOf(element);
              if (baseline !== undefined)
                add(next.left, baseline - 0.5, 8, 1, "tick");
            }
          }
        }
      });
    }
    if (measure === "icon center") {
      add(r.left + r.width / 2 - 0.5, r.top, 1, r.height, "keyline");
    }
    if (measure.includes("keyline")) {
      const x = textStart(target);
      if (x !== undefined) add(x - 0.5, r.top, 1, r.height, "keyline");
    }
    if (measure === "lines") {
      const style = styleOf(target);
      const seam = r.top + px(style.paddingTop) + px(style.lineHeight);
      add(r.left, seam - 0.5, r.width, 1, "keyline");
      for (const line of target.querySelectorAll("label, span")) {
        const base = baselineOf(line);
        if (base !== undefined) add(r.left, base - 0.5, 8, 1, "tick");
      }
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
 * One bucket with the active Storybook context or the all-tier comparison.
 */
export function BucketPage({
  rule,
  why,
  controls,
  children,
}: {
  readonly rule: ReactNode;
  readonly why: ReactNode;
  readonly controls?: ReactNode;
  readonly children: (tier: Tier, label: string) => ReactNode;
}): ReactElement {
  const { tier: context } = useContext(BucketContext);
  return (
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
        {controls}
      </header>
      {tiers
        .filter(({ tier }) => context === "all" || context === tier)
        .map(({ tier, label }) => (
          <section key={tier} className={tier} aria-label={label}>
            <h2>{label}</h2>
            {children(tier, label)}
          </section>
        ))}
    </main>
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
  layout = "scroll",
  dir,
  useBodyBaseline = false,
  compositeMarkGuide = false,
}: {
  readonly children: ReactNode;
  readonly style?: CSSProperties;
  readonly layout?: "scroll" | "stack" | "control";
  readonly dir?: "ltr" | "rtl";
  readonly useBodyBaseline?: boolean;
  readonly compositeMarkGuide?: boolean;
}): ReactElement {
  const ref = useRef<HTMLDivElement>(null);
  const { bands, grid } = useContext(BucketContext);
  const [shapes, setShapes] = useState<Shape[]>([]);
  const [grids, setGrids] = useState<BaselineGrid[]>([]);
  const [lines, setLines] = useState<number[]>([]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: direction changes DOM geometry without resizing the row.
  useLayoutEffect(() => {
    const row = ref.current;
    if (!row || (!bands && !grid && layout !== "control")) {
      setShapes([]);
      setGrids([]);
      return;
    }
    const watched = new Map<Document, MutationObserver>();
    const update = (): void => {
      const origin = row.getBoundingClientRect();
      const peers = [
        ...row.querySelectorAll<HTMLElement>(":scope > [data-peer]"),
      ];
      const next = bands ? peers.flatMap(measurePeer) : [];
      const guide = (x: number, y: number, w: number, h: number) => {
        next.push({ x, y, w, h, kind: "guide" });
      };
      const body = row.querySelector("[data-body-reference]");
      const reference = body ?? peers[0]?.firstElementChild;
      const rowTops = body
        ? [
            ...new Set(
              peers.map(
                (peer) => peer.getBoundingClientRect().top - origin.top,
              ),
            ),
          ]
        : [0];
      if (body) setLines(rowTops.slice(1));
      if (bands && reference && layout === "stack") {
        const first = peers[0];
        const target = first && targetsOf(first)[0];
        if (
          target &&
          (first.dataset.measure === "inline" ||
            first.dataset.measure === "keyline")
        ) {
          const edges =
            first.dataset.measure === "inline"
              ? inlineEdges(target.element)
              : [textStart(target.element)];
          for (const x of edges) {
            if (x !== undefined)
              guide(x + target.dx - 0.5, origin.top, 1, origin.height);
          }
        }
      }
      if (bands && reference && layout !== "stack") {
        const r = reference.getBoundingClientRect();
        const base = baselineOf(reference);
        if (!body) guide(r.left, origin.top, 1, origin.height);
        const horizontalGuide = (y: number) =>
          guide(origin.left, y, origin.width, 1);
        const margin = px(styleOf(reference).marginBottom);
        for (const top of rowTops) {
          if (body) horizontalGuide(top + origin.top);
          horizontalGuide(r.bottom + top + margin);
          if (base !== undefined) horizontalGuide(base + top);
        }
      }
      setShapes(
        next.map((s) => ({ ...s, x: s.x - origin.left, y: s.y - origin.top })),
      );
      setGrids(
        grid
          ? gridOutsideCaptions(
              row,
              origin,
              measureGrid(
                row,
                origin,
                row.querySelector("[data-grid-body-reference]") ?? reference,
              ),
              rowTops,
            )
          : [],
      );
      // Measuring inserts and removes baseline markers; those are not moves.
      for (const observer of watched.values()) observer.takeRecords();
    };
    update();
    let frame = 0;
    const schedule = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(row);
    for (const peer of row.querySelectorAll(":scope > [data-peer]"))
      observer.observe(peer);
    for (const crop of row.querySelectorAll("[data-rail-crop]"))
      observer.observe(crop);
    const controller = new AbortController();
    const { signal } = controller;
    const capture = { signal, capture: true };
    row.addEventListener("toggle", schedule, capture);
    const scrollport = row.parentElement;
    if (grid && scrollport) {
      observer.observe(scrollport);
      scrollport.addEventListener("scroll", schedule, { signal });
    }
    row.ownerDocument.fonts.addEventListener("loadingdone", schedule, {
      signal,
    });
    // Content in a frame can move, scroll or hide without resizing the row.
    for (const frame of row.querySelectorAll("iframe")) {
      const watchDocument = () => {
        const doc = frame.contentDocument;
        if (!doc || watched.has(doc)) return;
        const mutations = new MutationObserver(schedule);
        mutations.observe(doc, {
          subtree: true,
          childList: true,
          attributes: true,
          characterData: true,
        });
        watched.set(doc, mutations);
        doc.addEventListener("scroll", schedule, capture);
        doc.addEventListener("transitionend", schedule, capture);
        // Frame styles and fonts can finish loading after the portal renders.
        doc.head.addEventListener("load", schedule, capture);
        doc.fonts.addEventListener("loadingdone", schedule, { signal });
        schedule();
      };
      // Loading srcdoc replaces the initial document.
      frame.addEventListener("load", watchDocument, { signal });
      watchDocument();
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controller.abort();
      for (const mutations of watched.values()) mutations.disconnect();
    };
  }, [bands, grid, layout, dir, useBodyBaseline]);
  return (
    <div
      dir={dir}
      style={{
        overflowX: "auto",
        paddingBlock: "var(--ds-spacing-item-block)",
      }}
    >
      <div
        ref={ref}
        className="spacing-bucket-row"
        data-layout={layout}
        style={style}
      >
        {grid && useBodyBaseline && (
          <p
            data-grid-body-reference=""
            aria-hidden="true"
            className="bucket-grid-body-reference"
          >
            Body text
          </p>
        )}
        {layout === "control" &&
          [undefined, ...lines].map((top) => (
            <p
              key={top ?? "first"}
              className="bucket-body-reference"
              data-body-reference={top === undefined ? "" : undefined}
              aria-hidden={top !== undefined || undefined}
              style={top === undefined ? undefined : { top }}
            >
              Body text
            </p>
          ))}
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
            data-measurement={s.kind}
            aria-hidden="true"
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              transform: `translate(${s.x}px, ${s.y}px)`,
              width: Math.max(s.w, 0),
              height: Math.max(s.h, 0),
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
                }}
              >
                {s.label}
              </small>
            )}
          </span>
        ))}
        {bands && compositeMarkGuide && (
          <span
            aria-hidden="true"
            className="ds"
            data-composite-mark-guide=""
          />
        )}
      </div>
    </div>
  );
}

export const inlineInset = {
  aside: true,
  axis: "inline",
  measure: "inline",
} as const;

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
  axis,
  aside,
  controlField,
  gridReference,
  children,
}: {
  readonly name?: string;
  readonly measure?:
    | "block"
    | "block fit"
    | "inline"
    | "lines"
    | "gaps"
    | "mark gap"
    | "keyline"
    | "icon center"
    | "none"
    | "block inline gaps";
  readonly target?: string;
  readonly edge?: string;
  readonly axis?: "inline" | "block";
  readonly aside?: boolean;
  /** Use the shared control field width, or set a specimen-specific width. */
  readonly controlField?: boolean | string;
  /** Measured text in an embedded frame, which supplies the frame's grid. */
  readonly gridReference?: string;
  readonly children: ReactNode;
}): ReactElement {
  const fieldWidth =
    typeof controlField === "string" ? controlField : undefined;
  return (
    <div
      data-peer=""
      data-measure={measure}
      data-target={target}
      data-edge={edge}
      data-axis={axis}
      data-grid-reference={gridReference}
      className={aside ? "bucket-peer bucket-peer-aside" : "bucket-peer"}
    >
      {controlField ? (
        <div
          className="bucket-control-field"
          style={{ inlineSize: fieldWidth }}
        >
          {children}
        </div>
      ) : (
        children
      )}
      {name && <small style={{ maxInlineSize: "20rem" }}>{name}</small>}
    </div>
  );
}

/**
 * Renders `children` in a desktop-width frame, so a component that switches
 * to its mobile layout below a viewport width (SideNavigation's full-screen
 * menu) keeps its desktop layout in a narrow story. The frame clones the
 * page's stylesheets and theme classes and applies the specimen's tier.
 * Its block size is fixed, because a desktop rail fills its viewport's height.
 * A story with its own document-level portals can load its preview directly.
 */
export function DesktopFrame({
  title,
  className,
  rail,
  blockSize = "20rem",
  storyId,
  children,
}: {
  readonly title: string;
  readonly className: string;
  readonly rail?: boolean;
  readonly blockSize?: string;
  readonly storyId?: string;
  readonly children?: ReactNode;
}): ReactElement {
  const [body, setBody] = useState<HTMLElement | null>(null);
  const railCrop = useRef<HTMLDivElement>(null);
  const { scheme, density } = useContext(BucketContext);
  const source = storyId
    ? `./iframe.html?${new URLSearchParams({
        id: storyId,
        viewMode: "story",
        globals: `context:${className};scheme:${scheme};density:${density}`,
      })}`
    : undefined;

  useLayoutEffect(() => {
    if (!body) return;
    const doc = body.ownerDocument;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const containLink = (event: MouseEvent) => {
      const { target } = event;
      if (
        event.defaultPrevented ||
        !target ||
        !("closest" in target) ||
        typeof target.closest !== "function"
      ) {
        return;
      }
      const link = target.closest("a[href], area[href]") as Element | null;
      if (!link) return;
      event.preventDefault();
      if (
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const href = link.getAttribute("href");
      if (!href?.startsWith("#")) return;
      if (href.startsWith("#/")) {
        if (doc.defaultView) doc.defaultView.location.hash = href;
        return;
      }
      const destination = doc.getElementById(href.slice(1));
      destination?.focus({ preventScroll: true });
      destination?.scrollIntoView();
    };

    doc.addEventListener("click", containLink, options);
    doc.addEventListener("auxclick", containLink, options);
    doc.addEventListener("submit", (event) => event.preventDefault(), options);
    return () => controller.abort();
  }, [body]);

  useLayoutEffect(() => {
    if (!body || source) return;
    const root = document.documentElement;
    const frameRoot = body.ownerDocument.documentElement;
    const copyTheme = () => {
      frameRoot.className = root.className;
      body.className = document.body.className;
    };

    // Storybook can apply the scheme after the desktop frame has loaded.
    copyTheme();
    const observer = new MutationObserver(copyTheme);
    observer.observe(root, { attributeFilter: ["class"] });
    observer.observe(document.body, { attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [body, source]);

  useLayoutEffect(() => {
    const crop = railCrop.current;
    if (!crop || !body || !rail) return;
    let specimen: HTMLElement | null = null;
    let frame = 0;
    const measureRail = () => {
      crop.style.inlineSize = `${specimen?.getBoundingClientRect().width ?? 0}px`;
    };
    const resize = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measureRail);
    });
    const findRail = () => {
      const current = body.querySelector<HTMLElement>(".ds.side-navigation");
      if (current === specimen) return;
      resize.disconnect();
      specimen = current;
      if (specimen) resize.observe(specimen, { box: "border-box" });
      measureRail();
    };

    // The stock story can mount or replace its rail after the portal renders.
    const content = new MutationObserver(findRail);
    content.observe(body, { childList: true, subtree: true });
    findRail();
    return () => {
      content.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [body, rail]);

  function mountFrame(frame: HTMLIFrameElement) {
    const doc = frame.contentDocument;
    const expected = source
      ? new URL(source, frame.ownerDocument.baseURI).href
      : "about:srcdoc";
    if (doc?.URL.split("#")[0] !== expected) {
      setBody(null);
      if (source) frame.src = source;
      else frame.srcdoc = "";
      return;
    }
    if (!source) {
      for (const sheet of document.head.querySelectorAll(
        'style, link[rel="stylesheet"]',
      ))
        doc.head.append(sheet.cloneNode(true));
      doc.body.style.margin = "0";
    }
    setBody(doc.body);
  }
  const frame = (
    <iframe
      src={source}
      srcDoc={source ? undefined : ""}
      onLoad={(event) => mountFrame(event.currentTarget)}
      title={title}
      style={{
        display: "block",
        border: 0,
        inlineSize: "max(40rem, 640px)",
        blockSize,
      }}
    />
  );
  return (
    <div className={rail ? "spacing-bucket-rail" : undefined}>
      {rail ? (
        <div data-rail-crop="" ref={railCrop}>
          {frame}
        </div>
      ) : (
        frame
      )}
      {body &&
        !source &&
        createPortal(<div className={className}>{children}</div>, body)}
    </div>
  );
}
