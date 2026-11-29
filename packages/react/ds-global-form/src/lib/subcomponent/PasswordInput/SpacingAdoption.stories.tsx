import type { Meta, StoryObj } from "@storybook/react-vite";
import * as fixtures from "storybook/fixtures.options.js";
import { expect } from "storybook/test";
import { SelectInput } from "../SelectInput/index.js";
import { TextInput } from "../TextInput/index.js";
import { PasswordInput } from "./PasswordInput.js";

const tiers = ["site", "docs", "app"] as const;
const tierLabels: Record<(typeof tiers)[number], string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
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
const px = (value: string) => Number.parseFloat(value);

const part = (host: Element, selector: string): HTMLElement => {
  const element = host.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
};

/**
 * Where a text-bearing leaf's text box sits in its field. A single-line input
 * centres its text in its content box, so the content box's block edges fix
 * the text baseline.
 */
const textInsets = (field: Element, leaf: Element) => {
  const style = getComputedStyle(leaf);
  const edge = (side: "Top" | "Bottom") =>
    px(style[`padding${side}`]) + px(style[`border${side}Width`]);
  return {
    top: box(leaf).top - box(field).top,
    height: box(leaf).height,
    contentTop: box(leaf).top + edge("Top") - box(field).top,
    contentBottom: box(field).bottom - (box(leaf).bottom - edge("Bottom")),
    lineHeight: style.lineHeight,
    font: style.font,
    start: box(leaf).left + px(style.paddingInlineStart) - box(field).left,
    end: box(field).right - (box(leaf).right - px(style.paddingInlineEnd)),
  };
};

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

const assertTier = async (section: HTMLElement) => {
  const inset = resolve(section, "var(--ds-spacing-field)");
  const caret = resolve(section, "var(--ds-typography-body-font-size)");
  const field = part(section, ".input.password");
  const plain = part(section, ".input.text");
  const select = part(section, "select.input.select");
  const selectStyle = getComputedStyle(select);

  // The action displaces nothing: the field keeps the height, text box and
  // start inset of the same field without it, and of a Select.
  await expect(box(field).height).toBeCloseTo(box(plain).height, 1);
  await expect(box(field).height).toBeCloseTo(box(select).height, 1);
  const withAction = textInsets(field, part(field, ":scope > input"));
  const withoutAction = textInsets(plain, part(plain, ":scope > input"));
  await expect(withAction.top).toBeCloseTo(withoutAction.top, 1);
  await expect(withAction.height).toBeCloseTo(withoutAction.height, 1);
  await expect(withAction.contentTop).toBeCloseTo(withoutAction.contentTop, 1);
  await expect(withAction.contentBottom).toBeCloseTo(
    withoutAction.contentBottom,
    1,
  );
  await expect(withAction.lineHeight).toBe(withoutAction.lineHeight);
  await expect(withAction.font).toBe(withoutAction.font);
  await expect(withAction.start).toBeCloseTo(withoutAction.start, 1);
  await expect(withAction.start).toBeCloseTo(
    px(selectStyle.paddingInlineStart),
    1,
  );
  // It reads like the chevron: the text ends where a Select's does, and the
  // caret-sized icon sits one field inset from the edge.
  await expect(withAction.end).toBeCloseTo(px(selectStyle.paddingInlineEnd), 1);
  const icon = part(field, ".reveal-icon");
  await expect(box(icon).width).toBeCloseTo(caret, 1);
  await expect(box(icon).height).toBeCloseTo(caret, 1);
  await expect(box(field).right - box(icon).right).toBeCloseTo(inset, 1);
  // The action's target spans the field's height and the insets around the
  // icon, so a 24px square centred on it lands on the action alone.
  const toggle = part(field, ".reveal-toggle");
  await expect(box(toggle).height).toBeCloseTo(box(field).height, 1);
  await expect(box(toggle).width).toBeCloseTo(caret + 2 * inset, 1);
  await expect(box(toggle).width).toBeGreaterThanOrEqual(24);
  await expect(box(toggle).height).toBeGreaterThanOrEqual(24);
  await expect(hitsMinimumTarget(toggle)).toBe(true);
};

const meta = {
  title: "subcomponents/PasswordInput/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The reveal action is an in-field action drawn like a Select's chevron. Each
 * tier sets the password field beside the same field without the action and a
 * Select, then repeats with a field inset that no tier uses. The text box,
 * its content edges and the icon's size match; the action's target is at
 * least 24px square.
 */
export const InFieldAction: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section
          className={tier}
          data-action-tier={tier}
          key={tier}
          style={{ display: "grid", gap: "0.5rem", maxInlineSize: "24rem" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <PasswordInput name={`${tier}-password`} defaultValue="secret" />
          <TextInput name={`${tier}-plain`} defaultValue="secret" />
          <SelectInput name={`${tier}-select`} options={fixtures.fruits} />
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-action-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    for (const section of sections) await assertTier(section);
    for (const section of sections)
      section.style.setProperty("--ds-spacing-field", "13px");
    try {
      for (const section of sections) await assertTier(section);
    } finally {
      for (const section of sections)
        section.style.removeProperty("--ds-spacing-field");
    }
  },
};
