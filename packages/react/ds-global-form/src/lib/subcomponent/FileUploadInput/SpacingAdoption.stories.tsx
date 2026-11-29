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

/** Where a seated text's line box starts; equal fonts then share a baseline. */
const textTop = (text: Element) =>
  box(text).top + Number.parseFloat(getComputedStyle(text).paddingTop);

/** Whether a computed colour paints anything. */
const isPainted = (colour: string) =>
  colour !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(colour);

/** Whether every point of a 24px square centred on `element` hits it. */
const hitsMinimumTarget = (element: HTMLElement) => {
  element.scrollIntoView({ block: "center", inline: "center" });
  const { left, top, width, height } = box(element);
  const x = left + width / 2;
  const y = top + height / 2;
  const reach = 12 - 0.5;
  return [-reach, 0, reach].every((dx) =>
    [-reach, 0, reach].every((dy) =>
      element.contains(
        element.ownerDocument.elementFromPoint(x + dx, y + dy) ?? null,
      ),
    ),
  );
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
  // field inset from the text before it and from the row's inner edge. The
  // button owns both insets and its row's height, so its target is at least
  // 24px each way, stays inside its own row, and its glyph shares the row's
  // text baseline.
  const fieldInset = resolve(section, "var(--ds-spacing-field)");
  const caret = resolve(section, "var(--ds-typography-body-font-size)");
  for (const [index, item] of items.entries()) {
    const remove = part(item, ".file-remove");
    const name = part(item, ".file-name");
    const size = part(item, ".file-size");
    const glyph = part(remove, ":scope > .p");
    const removeStyle = getComputedStyle(remove);
    const border = Number.parseFloat(getComputedStyle(item).borderRightWidth);
    await expect(remove.getAttribute("aria-label")).toMatch(/^Remove .+/);
    await expect(Number.parseFloat(removeStyle.paddingInlineStart)).toBeCloseTo(
      fieldInset,
      1,
    );
    await expect(Number.parseFloat(removeStyle.paddingInlineEnd)).toBeCloseTo(
      fieldInset,
      1,
    );
    await expect(box(remove).width).toBeCloseTo(caret + 2 * fieldInset, 1);
    await expect(box(remove).left).toBeCloseTo(box(size).right, 1);
    await expect(box(item).right - border - box(remove).right).toBeCloseTo(
      0,
      1,
    );
    // The row's border quantizes at browser zoom while the button's negative
    // margin stays 1px, so the edges agree to within half a pixel.
    await expect(Math.abs(box(remove).top - box(item).top)).toBeLessThan(0.5);
    await expect(Math.abs(box(remove).bottom - box(item).bottom)).toBeLessThan(
      0.5,
    );
    await expect(box(remove).width).toBeGreaterThanOrEqual(24);
    await expect(box(remove).height).toBeGreaterThanOrEqual(24);
    await expect(hitsMinimumTarget(remove)).toBe(true);
    // Below its row, in the gap, no remove action takes the hit.
    const gapPoint = item.ownerDocument.elementFromPoint(
      box(remove).left + box(remove).width / 2,
      box(item).bottom + 1,
    );
    await expect(
      items.some((other) =>
        part(other, ".file-remove").contains(gapPoint ?? null),
      ),
    ).toBe(false);
    if (index > 0)
      await expect(box(remove).top).toBeGreaterThanOrEqual(
        box(part(items[index - 1], ".file-remove")).bottom,
      );
    for (const text of [name, size])
      await expect(textTop(glyph)).toBeCloseTo(textTop(text), 1);
    await expect(getComputedStyle(glyph).font).toBe(
      getComputedStyle(name).font,
    );
    // It displaces nothing: the row, its name's box and start, and the text
    // baselines are those without the action; the action's end slot stays
    // reserved.
    const withAction = [
      box(item).height,
      box(name).top,
      box(name).height,
      box(name).left,
      textTop(name),
      textTop(size),
    ];
    remove.style.display = "none";
    try {
      const withoutAction = [
        box(item).height,
        box(name).top,
        box(name).height,
        box(name).left,
        textTop(name),
        textTop(size),
      ];
      for (const [i, value] of withAction.entries())
        await expect(value).toBeCloseTo(withoutAction[i] ?? Number.NaN, 1);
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
  // The dash is painted: the overlay and the zone are shown, opaque and
  // visible, in a colour that isn't transparent.
  for (const style of [frame, getComputedStyle(dropZone)]) {
    await expect(style.visibility).toBe("visible");
    await expect(style.display).not.toBe("none");
    await expect(Number.parseFloat(style.opacity)).toBe(1);
  }
  await expect(frame.content).not.toBe("none");
  await expect(isPainted(frame.borderTopColor)).toBe(true);
  // Keyboard focus repaints the dash in a distinct colour, in normal and
  // forced colours alike.
  const rest = frame.borderTopColor;
  dropZone.focus();
  try {
    await expect(dropZone.matches(":focus-visible")).toBe(true);
    const focus = getComputedStyle(dropZone, "::after").borderTopColor;
    await expect(isPainted(focus)).toBe(true);
    await expect(focus).not.toBe(rest);
  } finally {
    dropZone.blur();
  }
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
    // Side by side: the upload root keeps a legacy fixed block size, so its
    // zone and list overflow it and would overlap a tier stacked below.
    <main
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, minmax(0, 28rem))",
        gap: "1.5rem",
        padding: "1rem",
      }}
    >
      {tiers.map((tier) => (
        <section
          className={tier}
          data-upload-tier={tier}
          key={tier}
          style={{ display: "grid", gap: "0.5rem", alignContent: "start" }}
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
