import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect } from "storybook/test";
import { FileUploadInput } from "./FileUploadInput.js";

const tiers = ["site", "docs", "app"] as const;
const tierLabels: Record<(typeof tiers)[number], string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
};

/** Distinct values that no tier uses, so each gap must follow its role. */
const testRoles = {
  "--ds-spacing-item-block": "7px",
  "--ds-spacing-item-inline": "9px",
  "--ds-spacing-control-inset": "3px",
  "--ds-spacing-field": "13px",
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

const Upload = ({ tier }: { tier: string }) => {
  const [value, setValue] = useState<File[]>(() => [
    new File(["first"], "first-report.txt", { type: "text/plain" }),
    new File(["second"], "second-report.txt", { type: "text/plain" }),
  ]);
  return (
    <FileUploadInput
      name={`${tier}-files`}
      multiple
      value={value}
      onChange={setValue}
    />
  );
};

const assertTier = async (section: HTMLElement) => {
  const itemBlock = resolve(section, "var(--ds-spacing-item-block)");
  const itemInline = resolve(section, "var(--ds-spacing-item-inline)");
  const dropZone = part(section, ".drop-zone");
  const list = part(section, ".file-list");
  const items = [...list.querySelectorAll<HTMLElement>(".file-item")];
  await expect(items).toHaveLength(2);

  await expect(box(list).top - box(dropZone).bottom).toBeCloseTo(itemBlock, 1);
  await expect(box(items[1]).top - box(items[0]).bottom).toBeCloseTo(
    itemBlock,
    1,
  );
  for (const item of items) {
    const name = part(item, ".file-name");
    const size = part(item, ".file-size");
    await expect(box(size).left - box(name).right).toBeCloseTo(itemInline, 1);
  }

  // The remove action reads like a Select's chevron: a caret-sized slot one
  // field inset from the text before it and from the row's inner edge.
  const fieldInset = resolve(section, "var(--ds-spacing-field)");
  const caret = resolve(section, "var(--ds-typography-body-font-size)");
  for (const item of items) {
    const remove = part(item, ".file-remove");
    const name = part(item, ".file-name");
    const border = Number.parseFloat(getComputedStyle(item).borderRightWidth);
    await expect(box(remove).width).toBeCloseTo(caret, 1);
    await expect(
      box(remove).left - box(part(item, ".file-size")).right,
    ).toBeCloseTo(fieldInset, 1);
    await expect(box(item).right - border - box(remove).right).toBeCloseTo(
      fieldInset,
      1,
    );
    // It displaces nothing: the row and its name keep the box they have
    // without the action.
    const withAction = [box(item).height, box(name).top, box(name).height];
    remove.style.display = "none";
    try {
      const withoutAction = [box(item).height, box(name).top, box(name).height];
      for (const [index, value] of withAction.entries())
        await expect(value).toBeCloseTo(withoutAction[index] ?? Number.NaN, 1);
    } finally {
      remove.style.removeProperty("display");
    }
  }

  // The drop zone takes the control seat's block padding, with no border
  // subtracted.
  const seat = resolve(dropZone, "var(--ds-control-padding-block)");
  await expect(seat).toBeGreaterThan(0);
  const style = getComputedStyle(dropZone);
  await expect(Number.parseFloat(style.paddingBlockStart)).toBeCloseTo(seat, 1);
  await expect(Number.parseFloat(style.paddingBlockEnd)).toBeCloseTo(seat, 1);

  // Its dashed frame takes no layout space: the box is the larger of its
  // minimum and its seated content, and a layout-free overlay paints the dash.
  for (const side of [
    "borderTopWidth",
    "borderRightWidth",
    "borderBottomWidth",
    "borderLeftWidth",
  ] as const)
    await expect(Number.parseFloat(style[side])).toBe(0);
  const content = box(part(dropZone, ".drop-zone-text")).height;
  await expect(box(dropZone).height).toBeCloseTo(
    Math.max(Number.parseFloat(style.minHeight), content + 2 * seat),
    1,
  );
  const frame = getComputedStyle(dropZone, "::after");
  await expect(frame.position).toBe("absolute");
  await expect(frame.pointerEvents).toBe("none");
  await expect(frame.borderTopStyle).toBe("dashed");
  await expect(Number.parseFloat(frame.borderTopWidth)).toBeGreaterThan(0);
};

const meta = {
  title: "subcomponents/FileUploadInput/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The drop zone, the file list and each file row's parts are items of one
 * unit. The drop zone takes the control seat's block padding. Each check then
 * repeats with distinct role values that no tier uses.
 */
export const Relationships: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section
          className={tier}
          data-upload-tier={tier}
          key={tier}
          style={{ display: "grid", gap: "0.5rem", maxInlineSize: "28rem" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <Upload tier={tier} />
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-upload-tier]"),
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
