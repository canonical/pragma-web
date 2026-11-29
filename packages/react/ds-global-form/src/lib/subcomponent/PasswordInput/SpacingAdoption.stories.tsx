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

/** Where a text-bearing leaf's text starts and ends, from its field's edges. */
const textInsets = (field: Element, leaf: Element) => {
  const style = getComputedStyle(leaf);
  return {
    top: box(leaf).top - box(field).top,
    height: box(leaf).height,
    start: box(leaf).left + px(style.paddingInlineStart) - box(field).left,
    end: box(field).right - (box(leaf).right - px(style.paddingInlineEnd)),
  };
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
  await expect(box(field).right - box(icon).right).toBeCloseTo(inset, 1);
};

const meta = {
  title: "subcomponents/PasswordInput/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The reveal action is an in-field action drawn like a Select's chevron. Each
 * tier sets the password field beside the same field without the action and a
 * Select, then repeats with a field inset that no tier uses.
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
