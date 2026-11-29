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

  // The next event starts one group gap below the previous payload, and the
  // connector reaches across that gap.
  await expect(
    box(events[1]).top - box(part(events[0], ".payload")).bottom,
  ).toBeCloseTo(group, 1);
  await expect(
    Number.parseFloat(getComputedStyle(events[0], "::before").bottom),
  ).toBeCloseTo(-group, 1);

  // The public hook still overrides the gap where it is set: on the event,
  // padding and connector follow it; on the content, the padding does.
  const content = part(events[0], ":scope > .content");
  const payload = part(events[0], ".payload");
  for (const [owner, connector] of [
    [events[0], true],
    [content, false],
  ] as const) {
    owner.style.setProperty("--timeline-event-spacing", "31px");
    try {
      await expect(box(events[1]).top - box(payload).bottom).toBeCloseTo(31, 1);
      await expect(
        Number.parseFloat(getComputedStyle(events[0], "::before").bottom),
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
