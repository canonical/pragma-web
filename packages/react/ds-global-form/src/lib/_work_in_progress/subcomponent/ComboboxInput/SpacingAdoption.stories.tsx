import type { Meta, StoryObj } from "@storybook/react-vite";
import type { UseComboboxPropGetters } from "downshift";
import { useState } from "react";
import * as fixtures from "storybook/fixtures.options.js";
import { expect, userEvent, waitFor } from "storybook/test";
import { SelectInput } from "../../../subcomponent/SelectInput/index.js";
import { TextInput } from "../../../subcomponent/TextInput/index.js";
import type { Option } from "../../../subcomponent/types.js";
import { ComboboxInput } from "./ComboboxInput.js";
import List from "./common/List/List.js";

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
  "--ds-spacing-action": "13px",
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

const getMenuProps = (() => ({
  id: "menu-id",
  role: "listbox",
  "aria-label": "Fruits",
  onMouseLeave: () => {},
})) as UseComboboxPropGetters<Option>["getMenuProps"];

const getItemProps = (({
  item: _item,
  index,
  ...rest
}: { item: Option; index?: number } & Record<string, unknown>) => ({
  id: `item-${index ?? "unknown"}`,
  role: "option",
  "aria-selected": false,
  ...rest,
})) as UseComboboxPropGetters<Option>["getItemProps"];

const Selected = ({ tier }: { tier: string }) => {
  const [value, setValue] = useState<string | string[] | undefined>([
    "apple",
    "banana",
    "cherry",
    "date",
    "elderberry",
  ]);
  return (
    <ComboboxInput
      name={`${tier}-fruits`}
      isMultiple
      options={fixtures.fruits}
      value={value}
      onChange={setValue}
    />
  );
};

const px = (value: string) => Number.parseFloat(value);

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

/** The reset displaces nothing and reads like a Select's chevron. */
const assertReset = async (section: HTMLElement) => {
  const inset = resolve(section, "var(--ds-spacing-field)");
  const caret = resolve(section, "var(--ds-typography-body-font-size)");
  const field = part(section, ".form-combobox > .combobox-input");
  const plain = part(section, ".input.text");
  const select = part(section, "select.input.select");
  const selectStyle = getComputedStyle(select);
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
  await expect(withAction.end).toBeCloseTo(px(selectStyle.paddingInlineEnd), 1);
  const reset = part(field, ".combobox-reset-button");
  const glyph = part(reset, ":scope > .reset-glyph");
  await expect(box(glyph).width).toBeCloseTo(caret, 1);
  await expect(box(field).right - box(glyph).right).toBeCloseTo(inset, 1);
  // The reset's target spans the field's height and the insets around its
  // glyph, so a 24px square centred on it lands on the reset alone.
  await expect(reset.getAttribute("aria-label")).toBe("Clear selection");
  await expect(box(reset).height).toBeCloseTo(box(field).height, 1);
  await expect(box(reset).width).toBeCloseTo(caret + 2 * inset, 1);
  await expect(box(reset).width).toBeGreaterThanOrEqual(24);
  await expect(box(reset).height).toBeGreaterThanOrEqual(24);
  await expect(hitsMinimumTarget(reset)).toBe(true);
};

/**
 * Each real combobox's list attaches to its own input with no gap, aligned on
 * the input's inline edges, however many comboboxes the page holds.
 */
const assertAttached = async (section: HTMLElement) => {
  const combobox = part(section, ".form-combobox");
  const field = part(combobox, ":scope > .combobox-input");
  const input = part(field, ":scope > input");
  const list = part(combobox, ":scope > .combobox-list");
  input.scrollIntoView({ block: "center" });
  await userEvent.click(input);
  await waitFor(() => expect(list.matches(":popover-open")).toBe(true));
  try {
    // An anchored popup follows a scrolled anchor on the next frame.
    await waitFor(() =>
      expect(box(list).top - box(field).bottom).toBeCloseTo(0, 1),
    );
    await expect(box(list).left).toBeCloseTo(box(field).left, 1);
    await expect(box(list).right).toBeCloseTo(box(field).right, 1);
  } finally {
    await userEvent.keyboard("{Escape}");
    input.blur();
    await waitFor(() => expect(list.matches(":popover-open")).toBe(false));
  }
};

const assertTier = async (section: HTMLElement) => {
  await assertReset(section);
  const itemBlock = resolve(section, "var(--ds-spacing-item-block)");
  const itemInline = resolve(section, "var(--ds-spacing-item-inline)");
  const action = resolve(section, "var(--ds-spacing-action)");

  // Selected values: inline gaps on one line, block gaps between lines, and
  // one block item gap above the input.
  const combobox = part(section, ".form-combobox");
  const row = part(combobox, ".selected-items");
  const chips = [...row.querySelectorAll<HTMLElement>(".chip")];
  await expect(chips.length).toBeGreaterThan(2);
  let wrapped = false;
  for (let index = 1; index < chips.length; index += 1) {
    const previous = box(chips[index - 1]);
    const current = box(chips[index]);
    if (Math.abs(current.top - previous.top) < 0.5)
      await expect(current.left - previous.right).toBeCloseTo(itemInline, 1);
    else {
      wrapped = true;
      await expect(current.top - previous.bottom).toBeCloseTo(itemBlock, 1);
    }
  }
  await expect(wrapped).toBe(true);
  await expect(
    box(part(combobox, ".combobox-input")).top - box(row).bottom,
  ).toBeCloseTo(itemBlock, 1);

  // Option rows: the control seat on both edges, the action inline inset on
  // both, and no gap or closure between rows.
  const list = part(section, ".adoption-list");
  const rows = [...list.querySelectorAll<HTMLElement>(":scope > li")];
  await expect(rows.length).toBeGreaterThan(2);
  await expect(px(getComputedStyle(list).marginBlockStart)).toBe(0);
  const seat = resolve(rows[0], "var(--ds-control-padding-block)");
  await expect(seat).toBeGreaterThan(0);
  for (const [index, option] of rows.entries()) {
    const style = getComputedStyle(option);
    await expect(Number.parseFloat(style.paddingBlockStart)).toBeCloseTo(
      seat,
      1,
    );
    await expect(Number.parseFloat(style.paddingBlockEnd)).toBeCloseTo(seat, 1);
    await expect(Number.parseFloat(style.paddingInlineStart)).toBeCloseTo(
      action,
      1,
    );
    await expect(Number.parseFloat(style.paddingInlineEnd)).toBeCloseTo(
      action,
      1,
    );
    await expect(Number.parseFloat(style.marginBlockEnd)).toBe(0);
    if (index > 0)
      await expect(box(option).top).toBeCloseTo(box(rows[index - 1]).bottom, 1);
  }
  // The list closes once: its border box rounds the rows up to the next
  // baseline unit.
  const baseline = resolve(list, "var(--ds-spacing-baseline)");
  const listStyle = getComputedStyle(list);
  const content =
    box(rows[rows.length - 1]).bottom -
    box(rows[0]).top +
    px(listStyle.borderTopWidth) +
    px(listStyle.borderBottomWidth);
  await expect(box(list).height).toBeCloseTo(
    Math.ceil(content / baseline - 0.001) * baseline,
    1,
  );

  await assertAttached(section);
};

const meta = {
  title: "_work_in_progress/subcomponent/ComboboxInput/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Selected values are items of one unit and sit one block item gap above the
 * input. Option rows are text-bearing rows painted as one set: each takes the
 * control seat and the action inline inset, and the list closes once. Each
 * real list attaches to its own input. The reset is an in-field action that
 * reads like a Select's chevron, displaces nothing and has a target at least
 * 24px square. Each check then repeats with distinct role values that no tier
 * uses.
 */
export const Relationships: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main
      style={{
        display: "grid",
        gap: "1.5rem",
        padding: "1rem",
        // Room to scroll each field to the middle, so its list fits below it.
        paddingBlockEnd: "20rem",
      }}
    >
      {tiers.map((tier) => (
        <section
          className={tier}
          data-combobox-tier={tier}
          key={tier}
          style={{ display: "grid", gap: "0.5rem", inlineSize: "14rem" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <Selected tier={tier} />
          <TextInput name={`${tier}-plain`} defaultValue="Apple" />
          <SelectInput name={`${tier}-select`} options={fixtures.fruits} />
          <List
            className="adoption-list"
            style={{
              inset: `auto 1rem ${1 + tiers.indexOf(tier) * 10}rem auto`,
            }}
            items={fixtures.fruits.slice(0, 4)}
            getMenuProps={getMenuProps}
            getItemProps={getItemProps}
            highlightedIndex={-1}
            convertItemToString={(item: Option | null) => item?.label ?? ""}
            fieldValue=""
            valueKey={"value" as keyof Option}
            isOpen
          />
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-combobox-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    await waitFor(() =>
      expect(
        [...canvasElement.querySelectorAll(".adoption-list")].every((list) =>
          list.matches(":popover-open"),
        ),
      ).toBe(true),
    );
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
