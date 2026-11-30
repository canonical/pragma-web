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

const firstText = (element: Element): Node | undefined => {
  const walker = element.ownerDocument.createTreeWalker(element, 4);
  for (let node = walker.nextNode(); node; node = walker.nextNode())
    if (node.textContent?.trim()) return node;
  return undefined;
};

/**
 * The text baseline of `element`, or undefined when it holds no text. A
 * zero-size marker after its first text node is measured and removed at once,
 * so the layout is the same before and after.
 */
const baselineOf = (element: Element): number | undefined => {
  const text = firstText(element);
  if (!text?.parentNode) return undefined;
  const marker = element.ownerDocument.createElement("span");
  marker.style.cssText = "display:inline-block;inline-size:0;block-size:0";
  text.parentNode.insertBefore(marker, text.nextSibling);
  const top = marker.getBoundingClientRect().top;
  marker.remove();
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
  return getComputedStyle(element).direction === "rtl" ? rect.right : rect.left;
};

/** Insets, gaps and keylines of one peer, in viewport coordinates. */
const measurePeer = (peer: HTMLElement): Shape[] => {
  const shapes: Shape[] = [];
  const add = (x: number, y: number, w: number, h: number, kind: Kind) =>
    shapes.push({ x, y, w, h, kind });
  const measure = peer.dataset.measure ?? "block";
  const targets = peer.dataset.target
    ? [...peer.querySelectorAll(peer.dataset.target)]
    : [peer.firstElementChild].filter((node): node is Element => !!node);
  for (const target of targets) {
    const r = target.getBoundingClientRect();
    if (/block|inline/.test(measure)) {
      const s = getComputedStyle(target);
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
      // Block gaps run between margin boxes, so a text seat's own grid
      // compensation is not read as a gap.
      const kids = [...target.children].map((kid) => {
        const rect = kid.getBoundingClientRect();
        const s = getComputedStyle(kid);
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
            y: r.bottom + px(getComputedStyle(reference).marginBottom),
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
    };
    update();
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    });
    observer.observe(row);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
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
 * first element.
 */
export function Peer({
  name,
  measure = "block",
  target,
  children,
}: {
  readonly name: string;
  readonly measure?:
    | "block"
    | "inline"
    | "gaps"
    | "keyline"
    | "block inline gaps";
  readonly target?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div
      data-peer=""
      data-measure={measure}
      data-target={target}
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
