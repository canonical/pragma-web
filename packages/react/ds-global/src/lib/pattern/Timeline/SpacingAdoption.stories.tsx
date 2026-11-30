import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import Timeline from "./Timeline.js";

const tiers = ["site", "docs", "app"] as const;
const tierLabels: Record<(typeof tiers)[number], string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
};

/** Distinct values that no tier uses, so each gap must follow its role. */
const testRoles = {
  "--ds-spacing-group": "13px",
  "--ds-spacing-mark": "11px",
  "--ds-spacing-item-block": "7px",
  "--ds-spacing-item-inline": "9px",
};

/** Resolves a length in the context of `host`. */
const resolve = (host: Element, value: string): number => {
  const probe = document.createElement("div");
  probe.style.cssText = `display:block;position:absolute;visibility:hidden;inline-size:${value}`;
  host.append(probe);
  const size = probe.getBoundingClientRect().width;
  probe.remove();
  return size;
};

const box = (element: Element) => element.getBoundingClientRect();

const part = (host: Element, selector: string): HTMLElement => {
  const element = host.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
};

/**
 * The text seat's block-end margin, derived from the font metrics the seat
 * rounds: the applied inset plus the compensation that closes the content on
 * the baseline grid.
 */
const expectedEndMargin = (content: HTMLElement): number => {
  const grid = resolve(content, "var(--ds-spacing-baseline)");
  const nudge = resolve(content, "var(--ds-text-baseline-nudge)");
  const line = resolve(content, "var(--ds-typography-body-line-height)");
  const inset = Math.max(
    0,
    resolve(
      content,
      "var(--_text-seat-inset, var(--ds-spacing-control-inset, 0px))",
    ),
  );
  const precompensation = line + nudge;
  const compensation =
    Math.ceil((precompensation + nudge) / grid - 1e-3) * grid - precompensation;
  return inset + compensation;
};

/** The connector leaves the marker's block end, on its inline centre. */
const assertConnector = async (event: HTMLElement, marker: HTMLElement) => {
  const connector = getComputedStyle(marker, "::after");
  const left = Number.parseFloat(connector.left);
  const width = Number.parseFloat(connector.width);
  await expect(left + width / 2).toBeCloseTo(
    box(marker).left + box(marker).width / 2 - box(event).left,
    1,
  );
  await expect(Number.parseFloat(connector.top)).toBeCloseTo(
    box(marker).bottom - box(event).top,
    1,
  );
};

const assertTier = async (section: HTMLElement) => {
  const group = resolve(section, "var(--ds-spacing-group)");
  const mark = resolve(section, "var(--ds-spacing-mark)");
  const itemBlock = resolve(section, "var(--ds-spacing-item-block)");
  const itemInline = resolve(section, "var(--ds-spacing-item-inline)");
  const events = [...section.querySelectorAll<HTMLElement>(".timeline-event")];
  await expect(events).toHaveLength(2);

  for (const event of events) {
    const marker = part(event, ":scope > .marker");
    const actor = part(event, ".actor");
    const datetime = part(event, ".datetime");
    const payload = part(event, ".payload");
    await expect(box(actor).left - box(marker).right).toBeCloseTo(mark, 1);
    await expect(box(datetime).left - box(actor).right).toBeCloseTo(
      itemInline,
      1,
    );
    await expect(
      box(payload).top - Math.max(box(actor).bottom, box(datetime).bottom),
    ).toBeCloseTo(itemBlock, 1);
  }

  // The next event starts one group gap below the previous payload, after the
  // text seat's block-end compensation, and the connector reaches across
  // that gap.
  const content = part(events[0], ":scope > .content");
  const compensation = expectedEndMargin(content);
  await expect(
    Number.parseFloat(getComputedStyle(content).marginBlockEnd),
  ).toBeCloseTo(compensation, 1);
  await expect(
    box(events[1]).top - box(part(events[0], ".payload")).bottom,
  ).toBeCloseTo(group + compensation, 1);
  const marker0 = part(events[0], ":scope > .marker");
  await expect(
    Number.parseFloat(getComputedStyle(marker0, "::after").bottom),
  ).toBeCloseTo(-group, 1);

  // The public hook still overrides the gap where it is set: on the event,
  // padding and connector follow it; on the content, the padding does.
  const payload = part(events[0], ".payload");
  for (const [owner, connector] of [
    [events[0], true],
    [content, false],
  ] as const) {
    owner.style.setProperty("--timeline-event-spacing", "31px");
    try {
      await expect(box(events[1]).top - box(payload).bottom).toBeCloseTo(
        31 + compensation,
        1,
      );
      await expect(
        Number.parseFloat(getComputedStyle(marker0, "::after").bottom),
      ).toBeCloseTo(connector ? -31 : -group, 1);
    } finally {
      owner.style.removeProperty("--timeline-event-spacing");
    }
  }
};

const meta = {
  title: "_work_in_progress/pattern/Timeline/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Distinct type and inset values that no tier uses. */
const testType = {
  "--ds-typography-body-font-size": "15px",
  "--ds-typography-body-line-height": "28px",
  "--ds-spacing-control-inset": "3px",
};

const assertType = async (section: HTMLElement) => {
  const size = resolve(section, "var(--ds-typography-body-font-size)");
  const line = resolve(section, "var(--ds-typography-body-line-height)");
  const events = [...section.querySelectorAll<HTMLElement>(".timeline-event")];
  await expect(events).toHaveLength(2);
  for (const event of events) {
    // Every text part is in the tier's root type.
    for (const text of [
      event,
      part(event, ".actor"),
      part(event, ".datetime"),
      part(event, ".payload"),
    ]) {
      const style = getComputedStyle(text);
      await expect(Number.parseFloat(style.fontSize)).toBeCloseTo(size, 1);
      await expect(Number.parseFloat(style.lineHeight)).toBeCloseTo(line, 1);
    }
    // The text sits on the control seat: its first line starts at the
    // control inset plus the nudge.
    const content = part(event, ":scope > .content");
    const seat = resolve(event, "var(--ds-control-padding-block)");
    const start = Number.parseFloat(getComputedStyle(content).paddingTop);
    await expect(start).toBeCloseTo(seat, 1);
    // The marker is centred on the first line, and the connector leaves
    // from the marker's block end.
    const marker = part(event, ":scope > .marker");
    await expect(box(marker).top + box(marker).height / 2).toBeCloseTo(
      box(content).top + start + line / 2,
      1,
    );
    await assertConnector(event, marker);
    // The block end is closed by the seat's compensation, so the event's
    // occupied height is the first-line start, the lines, and that margin.
    const end = expectedEndMargin(content);
    await expect(
      Number.parseFloat(getComputedStyle(content).marginBlockEnd),
    ).toBeCloseTo(end, 1);
    // The next event starts after this event's height, the end margin and
    // the event gap, so losing the margin shortens the occupied height.
    if (event === events[0]) {
      const gap =
        Number.parseFloat(
          getComputedStyle(event.parentElement as HTMLElement).rowGap,
        ) || 0;
      await expect(box(events[1]).top - box(event).top).toBeCloseTo(
        box(content).bottom + end - box(event).top + gap,
        1,
      );
    }
    if (event !== events[0]) continue;

    // A marker size set on the marker itself takes effect; the marker stays
    // centred on the first line and the connector follows its centre and
    // block end.
    marker.style.setProperty("--timeline-marker-size", "20px");
    try {
      await expect(box(marker).width).toBeCloseTo(20, 1);
      await expect(box(marker).top + box(marker).height / 2).toBeCloseTo(
        box(content).top + start + line / 2,
        1,
      );
      await assertConnector(event, marker);
    } finally {
      marker.style.removeProperty("--timeline-marker-size");
    }

    // A marker offset set on the marker moves the marker, and the connector
    // leaves from its new block end.
    marker.style.setProperty("--timeline-marker-offset", "28px");
    try {
      await expect(box(marker).top - box(event).top).toBeCloseTo(28, 1);
      await assertConnector(event, marker);
    } finally {
      marker.style.removeProperty("--timeline-marker-offset");
    }

    // The text-layout inset moves the first line and the marker together.
    // Where the seat already clamps its inset (the substitute type), the line
    // stays put and the marker must stay centred on it.
    event.style.setProperty("--_text-seat-inset", "0px");
    try {
      const moved = Number.parseFloat(getComputedStyle(content).paddingTop);
      await expect(box(marker).top + box(marker).height / 2).toBeCloseTo(
        box(content).top + moved + line / 2,
        1,
      );
      await assertConnector(event, marker);
    } finally {
      event.style.removeProperty("--_text-seat-inset");
    }
  }
};

/**
 * Event text takes the tier's root type and the control seat, and the marker
 * is centred on the first line, (line − marker) / 2 below the seat's
 * block-start padding. The check then repeats with a type size, line height
 * and control inset that no tier uses.
 */
export const TierType: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section className={tier} data-timeline-tier={tier} key={tier}>
          <h2>{tierLabels[tier]}</h2>
          <Timeline>
            <Timeline.Content>
              <Timeline.Event actor="John Doe" datetime="January 15, 2024">
                Created the initial document draft
              </Timeline.Event>
              <Timeline.Event actor="Jane Smith" datetime="January 16, 2024">
                Reviewed and added comments
              </Timeline.Event>
            </Timeline.Content>
          </Timeline>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-timeline-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    for (const section of sections) await assertType(section);
    for (const section of sections)
      for (const [name, value] of Object.entries(testType))
        section.style.setProperty(name, value);
    try {
      for (const section of sections) await assertType(section);
    } finally {
      for (const section of sections)
        for (const name of Object.keys(testType))
          section.style.removeProperty(name);
    }
  },
};

/**
 * The marker sits one mark gap from its content; actor, datetime and payload
 * are items of one unit; and events are one group gap apart, with the
 * connector spanning that gap. Each check then repeats with distinct role
 * values that no tier uses.
 */
export const Relationships: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section className={tier} data-timeline-tier={tier} key={tier}>
          <h2>{tierLabels[tier]}</h2>
          <Timeline>
            <Timeline.Content>
              <Timeline.Event actor="John Doe" datetime="January 15, 2024">
                Created the initial document draft
              </Timeline.Event>
              <Timeline.Event actor="Jane Smith" datetime="January 16, 2024">
                Reviewed and added comments
              </Timeline.Event>
            </Timeline.Content>
          </Timeline>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-timeline-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    for (const section of sections) await assertTier(section);
    for (const section of sections)
      for (const [name, value] of Object.entries(testRoles))
        section.style.setProperty(name, value);
    try {
      for (const section of sections) await assertTier(section);
    } finally {
      for (const section of sections)
        for (const name of Object.keys(testRoles))
          section.style.removeProperty(name);
    }
  },
};
