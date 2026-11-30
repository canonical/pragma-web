import { Field, Form } from "@canonical/react-ds-global-form";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect } from "storybook/test";
import { FileTree } from "./index.js";
import "@canonical/react-ds-global-form/dist/esm/index.css";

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

const assertTier = async (section: HTMLElement) => {
  const mark = resolve(section, "var(--ds-spacing-mark)");
  const nodes = [...section.querySelectorAll<HTMLElement>(".ds.node")];
  await expect(nodes.length).toBeGreaterThan(1);
  for (const node of nodes) {
    const icon = node.querySelector(":scope > .icon");
    const name = node.querySelector(":scope > .nodename");
    if (!icon || !name) throw new Error("Missing node icon or name");
    await expect(
      name.getBoundingClientRect().left - icon.getBoundingClientRect().right,
    ).toBeCloseTo(mark, 1);

    // Indentation follows the mark: guides sit one mark gap apart, and a
    // top-level node's empty block cancels its own gap exactly.
    const indentation = node.querySelector(":scope > .indentation-block");
    if (!indentation) throw new Error("Missing indentation block");
    const guides = [
      ...indentation.querySelectorAll<HTMLElement>(
        ":scope > .indent-block:not(.empty)",
      ),
    ];
    for (let index = 1; index < guides.length; index += 1)
      await expect(
        guides[index].getBoundingClientRect().left -
          guides[index - 1].getBoundingClientRect().right,
      ).toBeCloseTo(mark, 1);
    if (guides.length === 0) {
      const style = getComputedStyle(node);
      const contentStart =
        node.getBoundingClientRect().left +
        Number.parseFloat(style.borderLeftWidth) +
        Number.parseFloat(style.paddingLeft);
      await expect(icon.getBoundingClientRect().left).toBeCloseTo(
        contentStart,
        1,
      );
    }
  }
  const deepest = Math.max(
    ...nodes.map(
      (node) =>
        node.querySelectorAll(":scope > .indentation-block > .indent-block")
          .length,
    ),
  );
  await expect(deepest).toBeGreaterThan(1);
};

const meta = {
  title: "FileTree/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A node's icon is a mark beside its name, so they sit one mark gap apart.
 * The check then repeats with a mark gap that no tier uses.
 */
export const NodeMarkGap: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section
          className={tier}
          data-tree-tier={tier}
          key={tier}
          style={{ maxInlineSize: "20rem" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <FileTree>
            <FileTree.Folder name="src" defaultOpen>
              <FileTree.File name="alpha.ts" />
              <FileTree.Folder name="lib" defaultOpen>
                <FileTree.File name="beta.ts" />
              </FileTree.Folder>
            </FileTree.Folder>
          </FileTree>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-tree-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    for (const section of sections) await assertTier(section);
    for (const section of sections)
      section.style.setProperty("--ds-spacing-mark", "11px");
    try {
      for (const section of sections) await assertTier(section);
    } finally {
      for (const section of sections)
        section.style.removeProperty("--ds-spacing-mark");
    }
  },
};

/** Distinct type, inset and mark values that no tier uses. */
const testType = {
  "--ds-typography-body-font-size": "15px",
  "--ds-typography-body-line-height": "28px",
  "--ds-spacing-control-inset": "3px",
  "--ds-spacing-mark": "11px",
};

const assertTypeTier = async (section: HTMLElement) => {
  const size = resolve(section, "var(--ds-typography-body-font-size)");
  const line = resolve(section, "var(--ds-typography-body-line-height)");
  const mark = resolve(section, "var(--ds-spacing-mark)");
  const grid = resolve(section, "var(--ds-spacing-baseline)");
  const nodes = [...section.querySelectorAll<HTMLElement>(".ds.node")].filter(
    (node) => !node.closest("[data-tree-capped]"),
  );
  await expect(nodes.length).toBeGreaterThan(2);
  for (const node of nodes) {
    // Names are root-size text, and each row sits on the control seat.
    const style = getComputedStyle(node);
    await expect(Number.parseFloat(style.fontSize)).toBeCloseTo(size, 1);
    await expect(Number.parseFloat(style.lineHeight)).toBeCloseTo(line, 1);
    const seat = resolve(node, "var(--ds-control-padding-block)");
    await expect(seat).toBeGreaterThan(0);
    const name = part(node, ":scope > .nodename");
    await expect(box(node).height).toBeCloseTo(line + 2 * seat, 1);
    await expect(box(name).top - box(node).top).toBeCloseTo(seat, 1);
    // The icon is body-sized.
    await expect(box(part(node, ":scope > .icon")).width).toBeCloseTo(size, 1);
  }
  // Each depth steps one icon plus one mark gap: a child's icon sits under
  // its parent's name.
  const [folder, child] = nodes;
  if (!folder || !child) throw new Error("Missing folder or child");
  await expect(box(part(child, ":scope > .icon")).left).toBeCloseTo(
    box(part(folder, ":scope > .nodename")).left,
    1,
  );
  await expect(
    box(part(child, ":scope > .icon")).left -
      box(part(folder, ":scope > .icon")).left,
  ).toBeCloseTo(size + mark, 1);
  // The abutting rows close once, on the grid.
  const tree = part(section, "ul[role='tree']");
  const rows = nodes.reduce((sum, node) => sum + box(node).height, 0);
  await expect(box(tree).height).toBeGreaterThanOrEqual(rows - 0.05);
  await expect(box(tree).height).toBeLessThan(rows + grid - 0.05);
  await expect(box(tree).height / grid).toBeCloseTo(
    Math.round(box(tree).height / grid),
    2,
  );
  // A capped tree with a header scrolls; its list still closes on the grid.
  const capped = part(section, "[data-tree-capped] .file-tree");
  const cappedList = part(capped, "ul[role='tree']");
  const cappedRows = [...cappedList.querySelectorAll<HTMLElement>(".ds.node")];
  const cappedSum = cappedRows.reduce((sum, node) => sum + box(node).height, 0);
  await expect(capped.scrollHeight).toBeGreaterThan(capped.clientHeight + 1);
  await expect(box(cappedList).height).toBeGreaterThanOrEqual(cappedSum - 0.05);
  await expect(box(cappedList).height).toBeLessThan(cappedSum + grid - 0.05);
  await expect(box(cappedList).height / grid).toBeCloseTo(
    Math.round(box(cappedList).height / grid),
    2,
  );
};

/**
 * Node names take the tier's root type, icons the body size, and each row
 * the control seat; the rows close once on the grid. The check then repeats
 * with a type size, line height, control inset and mark gap that no tier
 * uses.
 */
export const TierType: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section
          className={tier}
          data-tree-tier={tier}
          key={tier}
          style={{ maxInlineSize: "20rem" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <FileTree>
            <FileTree.Folder name="src" defaultOpen>
              <FileTree.File name="alpha.ts" />
              <FileTree.File name="beta.ts" />
            </FileTree.Folder>
          </FileTree>
          <div data-tree-capped>
            <FileTree
              style={{ maxBlockSize: "10rem" }}
              header={<div style={{ blockSize: "2rem" }}>Header</div>}
            >
              <FileTree.File name="a.ts" />
              <FileTree.File name="b.ts" />
              <FileTree.File name="c.ts" />
              <FileTree.File name="d.ts" />
              <FileTree.File name="e.ts" />
            </FileTree>
          </div>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-tree-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    for (const section of sections) await assertTypeTier(section);
    for (const section of sections)
      for (const [name, value] of Object.entries(testType))
        section.style.setProperty(name, value);
    try {
      for (const section of sections) await assertTypeTier(section);
    } finally {
      for (const section of sections)
        for (const name of Object.keys(testType))
          section.style.removeProperty(name);
    }
  },
};

const box = (element: Element) => element.getBoundingClientRect();
const px = (value: string) => Number.parseFloat(value);

const part = (host: Element, selector: string): HTMLElement => {
  const element = host.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
};

const SearchSpecimen = ({ actions }: { actions: boolean }) => {
  const [query, setQuery] = useState("alpha");
  return (
    <div data-search-actions={actions}>
      <FileTree
        onSearch={setQuery}
        searchQuery={query}
        header={<FileTree.SearchBox />}
      >
        <FileTree.File name="alpha.ts" />
      </FileTree>
    </div>
  );
};

/** The input's text box and insets, from its field's edges. */
const textInsets = (field: Element) => {
  const input = part(field, ":scope > .input");
  const style = getComputedStyle(input);
  return {
    top: box(input).top - box(field).top,
    height: box(input).height,
    start: box(input).left + px(style.paddingInlineStart) - box(field).left,
    textEnd: box(input).right - px(style.paddingInlineEnd),
  };
};

const assertSearchTier = async (section: HTMLElement) => {
  const inset = resolve(section, "var(--ds-spacing-field)");
  const caret = resolve(section, "var(--ds-typography-body-font-size)");
  const grid = resolve(section, "var(--ds-spacing-baseline)");
  const field = part(section, "[data-search-actions='true'] .search-box");
  const plain = part(section, "[data-search-actions='false'] .search-box");
  const select = part(section, "select.input.select");
  const selectStyle = getComputedStyle(select);

  // The search box is a field on the control seat: its block padding is the
  // seat's, no layout border is subtracted, and it closes on the grid.
  const seat = resolve(field, "var(--ds-control-padding-block)");
  await expect(seat).toBeGreaterThan(0);
  const style = getComputedStyle(field);
  await expect(px(style.paddingBlockStart)).toBeCloseTo(seat, 1);
  await expect(px(style.paddingBlockEnd)).toBeCloseTo(seat, 1);
  for (const side of [
    "borderTopWidth",
    "borderRightWidth",
    "borderBottomWidth",
    "borderLeftWidth",
  ] as const)
    await expect(px(style[side])).toBe(0);
  const occupied = box(field).height + px(style.marginBlockEnd);
  await expect(occupied / grid).toBeCloseTo(Math.round(occupied / grid), 2);

  // The actions displace nothing: the field keeps the height, text box and
  // insets of the same field without them, and a Select's height and start.
  await expect(box(field).height).toBeCloseTo(box(plain).height, 1);
  await expect(box(field).height).toBeCloseTo(box(select).height, 1);
  const withActions = textInsets(field);
  const withoutActions = textInsets(plain);
  await expect(withActions.top).toBeCloseTo(withoutActions.top, 1);
  await expect(withActions.height).toBeCloseTo(withoutActions.height, 1);
  await expect(withActions.start).toBeCloseTo(inset, 1);
  await expect(withActions.start).toBeCloseTo(withoutActions.start, 1);
  await expect(withActions.start).toBeCloseTo(
    px(selectStyle.paddingInlineStart),
    1,
  );
  await expect(box(plain).right - withoutActions.textEnd).toBeCloseTo(inset, 1);

  // Each action reads like the chevron: a caret-sized icon one field inset
  // after the text or the previous action, the last one field inset from the
  // edge, in a slot as wide as a Select's chevron slot. Each hit area fills
  // the field's height.
  const reset = part(field, ":scope > .reset");
  const search = part(field, ":scope > .search");
  const resetIcon = part(reset, ".icon");
  const searchIcon = part(search, ".icon");
  for (const icon of [resetIcon, searchIcon]) {
    await expect(box(icon).width).toBeCloseTo(caret, 1);
    await expect(box(icon).height).toBeCloseTo(caret, 1);
  }
  await expect(box(resetIcon).left - withActions.textEnd).toBeCloseTo(inset, 1);
  await expect(box(searchIcon).left - box(resetIcon).right).toBeCloseTo(
    inset,
    1,
  );
  await expect(box(field).right - box(searchIcon).right).toBeCloseTo(inset, 1);
  const chevronSlot =
    px(selectStyle.paddingInlineEnd) - px(selectStyle.paddingInlineStart);
  for (const action of [reset, search]) {
    await expect(box(action).width).toBeCloseTo(chevronSlot, 1);
    await expect(box(action).height).toBeCloseTo(box(field).height, 1);
  }

  // Glyphs are centred on the field's block axis.
  const centre = (element: Element) =>
    box(element).top + box(element).height / 2;
  for (const icon of [resetIcon, searchIcon])
    await expect(Math.abs(centre(icon) - centre(field))).toBeLessThan(0.5);

  // The text sits where a Select's does: its box is centred on the field, as
  // the Select's text is centred in its own box, with the same start.
  const input = part(field, ":scope > .input");
  const plainInput = part(plain, ":scope > .input");
  for (const [text, owner] of [
    [input, field],
    [plainInput, plain],
  ] as const) {
    await expect(centre(text) - box(owner).top).toBeCloseTo(
      box(select).height / 2,
      1,
    );
    await expect(
      box(text).left +
        px(getComputedStyle(text).paddingInlineStart) -
        box(owner).left,
    ).toBeCloseTo(px(selectStyle.paddingInlineStart), 1);
  }

  // The block-end stroke is a painted overlay on the field's ::after.
  const overlay = getComputedStyle(field, "::after");
  await expect(overlay.content).not.toBe("none");
  await expect(overlay.display).not.toBe("none");
  await expect(overlay.visibility).toBe("visible");
  await expect(px(overlay.opacity)).toBe(1);
  await expect(overlay.clipPath).toBe("none");
  await expect(overlay.maskImage).toBe("none");
  await expect(overlay.clip).toBe("auto");
  await expect(px(overlay.height)).toBeGreaterThan(0);
  const strokeWidth = resolve(field, "var(--ds-stroke-width)");
  await expect(strokeWidth).toBeGreaterThan(0);
  if (window.matchMedia("(forced-colors: active)").matches) {
    const text = (() => {
      const probe = document.createElement("div");
      probe.style.color = "CanvasText";
      field.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    })();
    // A border paints in whole device pixels, so 1px is 1 / 1.5 at 150%.
    const device =
      Math.max(1, Math.floor(strokeWidth * window.devicePixelRatio)) /
      window.devicePixelRatio;
    const painted = px(overlay.borderBlockEndWidth);
    await expect(painted).toBeGreaterThanOrEqual(device - 0.005);
    await expect(painted).toBeLessThanOrEqual(strokeWidth + 0.005);
    await expect(overlay.borderBlockEndStyle).toBe("solid");
    await expect(overlay.borderBlockEndColor).toBe(text);
  } else {
    const colour = (() => {
      const probe = document.createElement("div");
      probe.style.color = "var(--file-tree-search-box-border-color)";
      field.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    })();
    await expect(overlay.boxShadow).toContain(colour);
    await expect(overlay.boxShadow).toContain(`-${strokeWidth}px`);
  }
};

/**
 * The file tree's search box is a field on the control seat, and its reset
 * and search actions are in-field actions drawn like a Select's chevron. Each
 * tier sets it beside the same field without actions and a Select, then
 * repeats with a field inset and a control inset that no tier uses.
 */
export const SearchBox: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      <style>
        {
          "[data-search-actions='false'] .search-box > button { display: none; }"
        }
      </style>
      {tiers.map((tier) => (
        <section
          className={tier}
          data-search-tier={tier}
          key={tier}
          style={{ display: "grid", gap: "0.5rem", maxInlineSize: "20rem" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <SearchSpecimen actions />
          <SearchSpecimen actions={false} />
          <Form defaultValues={{ select: "alpha" }} onSubmit={() => undefined}>
            <Field
              name="select"
              label="Select"
              inputType="select"
              options={[{ label: "Alpha", value: "alpha" }]}
            />
          </Form>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-search-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    for (const section of sections) await assertSearchTier(section);
    for (const section of sections) {
      section.style.setProperty("--ds-spacing-field", "13px");
      section.style.setProperty("--ds-spacing-control-inset", "9px");
    }
    try {
      for (const section of sections) await assertSearchTier(section);
    } finally {
      for (const section of sections) {
        section.style.removeProperty("--ds-spacing-field");
        section.style.removeProperty("--ds-spacing-control-inset");
      }
    }
  },
};
