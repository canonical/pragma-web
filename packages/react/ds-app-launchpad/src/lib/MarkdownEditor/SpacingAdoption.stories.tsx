import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import MarkdownEditor from "./MarkdownEditor.js";

const tiers = ["site", "docs", "app"] as const;
const tierLabels: Record<(typeof tiers)[number], string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
};

/** Distinct values that no tier uses, so each gap must follow its role. */
const testRoles = {
  "--ds-spacing-item-inline": "9px",
  "--ds-spacing-item-block": "13px",
  "--ds-spacing-mark": "11px",
  "--ds-spacing-action": "13px",
  "--ds-spacing-field": "5px",
  "--ds-spacing-control-inset": "3px",
  "--ds-spacing-inset-surface-compact-inline": "15px",
  "--ds-spacing-inset-surface-compact-block": "6px",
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

const px = (value: string) => Number.parseFloat(value);

/** Each toolbar button is the square of the control seat. */
const assertButtons = async (editor: HTMLElement) => {
  const buttons = [...editor.querySelectorAll<HTMLElement>(".toolbar-button")];
  await expect(buttons.length).toBeGreaterThan(1);
  for (const button of buttons) {
    const seat = resolve(button, "var(--ds-control-padding-block)");
    await expect(seat).toBeGreaterThan(0);
    const side =
      resolve(button, "var(--ds-typography-body-line-height)") + 2 * seat;
    await expect(px(getComputedStyle(button).paddingBlockStart)).toBeCloseTo(
      seat,
      1,
    );
    await expect(box(button).width).toBeCloseTo(side, 1);
    await expect(box(button).height).toBeCloseTo(side, 1);
  }
};

/** Toolbar groups, separators and buttons sit one inline item gap apart. */
const assertToolbarGaps = async (editor: HTMLElement, itemInline: number) => {
  const toolbar = part(editor, ".toolbar");
  const items = [...toolbar.children];
  await expect(items.length).toBeGreaterThan(2);
  for (let index = 1; index < items.length; index += 1)
    await expect(
      box(items[index]).left - box(items[index - 1]).right,
    ).toBeCloseTo(itemInline, 1);
  for (const group of toolbar.querySelectorAll(".toolbar-group")) {
    const buttons = [...group.children];
    for (let index = 1; index < buttons.length; index += 1)
      await expect(
        box(buttons[index]).left - box(buttons[index - 1]).right,
      ).toBeCloseTo(itemInline, 1);
  }
};

/** The painted frame: top and inline edges on the selected tab only. */
const assertTabPaint = async (selected: HTMLElement, inactive: HTMLElement) => {
  const forced = matchMedia("(forced-colors: active)").matches;
  const chosen = getComputedStyle(selected);
  const resting = getComputedStyle(inactive);
  if (forced) {
    // The frame is a system-colour border on the selected tab's ::before,
    // open at the block end, with forced-colour adjustment left active.
    const frame = getComputedStyle(selected, "::before");
    const none = getComputedStyle(inactive, "::before");
    const text = (() => {
      const probe = document.createElement("i");
      probe.style.color = "CanvasText";
      selected.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    })();
    // A border paints in whole device pixels.
    const device =
      Math.max(1, Math.floor(window.devicePixelRatio)) /
      window.devicePixelRatio;
    await expect(chosen.forcedColorAdjust).toBe("auto");
    await expect(chosen.outlineStyle).toBe("none");
    await expect(chosen.backgroundImage).toBe("none");
    await expect(frame.content).not.toBe("none");
    await expect(frame.display).not.toBe("none");
    await expect(frame.visibility).toBe("visible");
    await expect(frame.position).toBe("absolute");
    await expect(frame.pointerEvents).toBe("none");
    for (const side of ["top", "right", "bottom", "left"] as const)
      await expect(px(frame[side])).toBe(0);
    for (const side of ["top", "left", "right"]) {
      await expect(frame.getPropertyValue(`border-${side}-style`)).toBe(
        "solid",
      );
      // Computed widths of a pseudo-element are not always snapped, so accept
      // the snapped width or the authored one.
      const width = px(frame.getPropertyValue(`border-${side}-width`));
      await expect(width).toBeGreaterThanOrEqual(device - 0.005);
      await expect(width).toBeLessThanOrEqual(1.005);
      await expect(frame.getPropertyValue(`border-${side}-color`)).toBe(text);
    }
    // The block end stays open: no border, on the frame or the tab.
    await expect(px(frame.borderBottomWidth)).toBe(0);
    await expect(frame.borderBottomStyle).toBe("none");
    await expect(px(chosen.borderBottomWidth)).toBe(0);
    // An inactive tab draws nothing.
    await expect(px(resting.outlineWidth)).toBe(0);
    await expect(none.content).toBe("none");
    await expect(resting.backgroundImage).toBe("none");
    return;
  }
  const border = getComputedStyle(
    selected.closest(".ds.markdown-editor") as Element,
  )
    .getPropertyValue("--markdown-editor-editor-border-color")
    .trim();
  const swatch = document.createElement("i");
  swatch.style.color = border;
  selected.append(swatch);
  const color = getComputedStyle(swatch).color;
  swatch.remove();
  const layers = (value: string) =>
    value
      .split(/,(?![^(]*\))/)
      .map((layer) => layer.trim())
      .filter(Boolean);
  const lengths = (layer: string) =>
    (layer.match(/-?\d+(\.\d+)?px/g) ?? []).map(px);
  // Only the three frame layers paint: block-start and both inline edges, one
  // stroke wide, no blur or spread. Any other non-zero layer is stray paint.
  const painted = (value: string) =>
    layers(value)
      .map(lengths)
      .filter((numbers) => numbers.some((number) => number !== 0));
  const expected = (stroke: number) => [
    [0, stroke, 0, 0],
    [stroke, 0, 0, 0],
    [-stroke, 0, 0, 0],
  ];
  const stroke = resolve(selected, "var(--ds-stroke-width)");
  await expect(stroke).toBeGreaterThan(0);
  await expect(painted(chosen.boxShadow)).toEqual(expected(stroke));
  for (const layer of layers(chosen.boxShadow).filter((layer) =>
    lengths(layer).some((number) => number !== 0),
  ))
    await expect(layer).toContain(color);
  // No paint at all on an inactive tab, spread included.
  await expect(painted(resting.boxShadow)).toEqual([]);
  await expect(resting.outlineStyle).toBe("none");
  await expect(chosen.outlineStyle).toBe("none");
};

/** Both inline insets of a pane keep the field inset. */
/**
 * The editor's frame: a layout-free overlay on a non-scrolling owner, so the
 * scroller carries no frame paint and a classic scrollbar cannot cover it.
 */
const assertFrame = async (editor: HTMLElement) => {
  const forced = matchMedia("(forced-colors: active)").matches;
  const owner = part(editor, ":scope > .editor-frame");
  const pane = part(owner, ".editor-content:not([hidden])");
  const frame = getComputedStyle(owner, "::after");
  const own = getComputedStyle(owner);
  const scroller = getComputedStyle(pane);
  await expect(own.overflowY).toBe("visible");
  await expect(own.position).toBe("relative");
  await expect(frame.content).not.toBe("none");
  await expect(frame.display).not.toBe("none");
  await expect(frame.visibility).toBe("visible");
  await expect(frame.position).toBe("absolute");
  await expect(frame.pointerEvents).toBe("none");
  for (const side of ["top", "right", "bottom", "left"] as const)
    await expect(px(frame[side])).toBe(0);
  await expect(box(owner).height).toBeCloseTo(box(pane).height, 1);
  // The frame spans the active pane, however the pane is sized.
  await expect(box(owner).width).toBeCloseTo(box(pane).width, 1);
  await expect(box(owner).left).toBeCloseTo(box(pane).left, 1);
  // The selected tab meets the pane: its seam cover sits above the frame and
  // covers the pane's first row at the tab's centre.
  const selected = editor.querySelector<HTMLElement>(
    ".view-mode-tabs > .tab.selected",
  );
  if (selected) {
    const cover = getComputedStyle(selected, "::after");
    const centre = box(selected).left + box(selected).width / 2;
    await expect(getComputedStyle(selected).position).toBe("relative");
    await expect(Number.parseInt(getComputedStyle(selected).zIndex)).toBe(1);
    await expect(frame.zIndex).toBe("auto");
    await expect(cover.backgroundColor).toBe(scroller.backgroundColor);
    await expect(px(cover.height)).toBe(1);
    await expect(px(cover.bottom)).toBe(-1);
    await expect(box(selected).bottom).toBeCloseTo(box(owner).top + 1, 1);
    if (centre < box(owner).right) {
      await expect(centre).toBeGreaterThan(box(owner).left);
    }
  }
  // The scroller itself paints no frame.
  await expect(scroller.boxShadow).toBe("none");
  await expect(scroller.outlineStyle).toBe("none");
  for (const side of ["Top", "Right", "Bottom", "Left"])
    await expect(
      px(scroller.getPropertyValue(`border-${side.toLowerCase()}-width`)),
    ).toBe(0);
  if (forced) {
    const probe = document.createElement("i");
    probe.style.color = "CanvasText";
    owner.append(probe);
    const text = getComputedStyle(probe).color;
    probe.remove();
    const device =
      Math.max(1, Math.floor(window.devicePixelRatio)) /
      window.devicePixelRatio;
    await expect(frame.boxShadow).toBe("none");
    for (const side of ["top", "right", "bottom", "left"]) {
      await expect(frame.getPropertyValue(`border-${side}-style`)).toBe(
        "solid",
      );
      const width = px(frame.getPropertyValue(`border-${side}-width`));
      await expect(width).toBeGreaterThanOrEqual(device - 0.005);
      await expect(width).toBeLessThanOrEqual(1.005);
      await expect(frame.getPropertyValue(`border-${side}-color`)).toBe(text);
    }
    return;
  }
  const stroke = (() => {
    const probe = document.createElement("i");
    probe.style.color = "#7b7b7b";
    owner.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  })();
  // One 1px inset stroke in the border colour, and no layout border.
  await expect(frame.boxShadow).toBe(`${stroke} 0px 0px 0px 1px inset`);
  for (const side of ["top", "right", "bottom", "left"])
    await expect(px(frame.getPropertyValue(`border-${side}-width`))).toBe(0);
};
const assertInsets = async (pane: HTMLElement, field: number) => {
  const style = getComputedStyle(pane);
  await expect(px(style.paddingInlineStart)).toBeCloseTo(field, 1);
  await expect(px(style.paddingInlineEnd)).toBeCloseTo(field, 1);
};

const assertTier = async (section: HTMLElement) => {
  const itemInline = resolve(section, "var(--ds-spacing-item-inline)");
  const mark = resolve(section, "var(--ds-spacing-mark)");
  const action = resolve(section, "var(--ds-spacing-action)");
  const field = resolve(section, "var(--ds-spacing-field)");

  const tabbed = part(section, "[data-variant='tabs']");
  await assertButtons(tabbed);
  await assertToolbarGaps(tabbed, itemInline);

  // Tabs take the control seat and the action inline inset, paint their
  // frame without layout, and the selected tab meets the editor.
  const tabs = [
    ...tabbed.querySelectorAll<HTMLElement>(".view-mode-tabs > .tab"),
  ];
  await expect(tabs).toHaveLength(2);
  for (const tab of tabs) {
    const style = getComputedStyle(tab);
    const seat = resolve(tab, "var(--ds-control-padding-block)");
    await expect(px(style.paddingBlockStart)).toBeCloseTo(seat, 1);
    await expect(px(style.paddingBlockEnd)).toBeCloseTo(seat, 1);
    await expect(px(style.paddingInlineStart)).toBeCloseTo(action, 1);
    await expect(px(style.paddingInlineEnd)).toBeCloseTo(action, 1);
    for (const side of [
      "borderTopWidth",
      "borderLeftWidth",
      "borderRightWidth",
      "borderBottomWidth",
    ] as const)
      await expect(px(style[side])).toBe(0);
  }
  const selected = part(tabbed, ".view-mode-tabs > .tab.selected");
  const inactive = tabs.find((tab) => tab !== selected) as HTMLElement;
  await assertTabPaint(selected, inactive);
  await expect(box(selected).bottom).toBeCloseTo(
    box(part(tabbed, ".top-bar")).bottom,
    1,
  );

  const previewed = part(section, "[data-variant='preview']");
  const scrolled = part(section, "[data-variant='scrolled']");
  await assertFrame(part(tabbed, ".markdown-editor"));
  await assertFrame(part(previewed, ".markdown-editor"));
  // A scrolled text area keeps its frame on the owner, at full extent.
  const scroller = part(scrolled, "textarea.editor-content");
  await expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
  scroller.scrollTop = scroller.scrollHeight;
  await expect(scroller.scrollTop).toBeGreaterThan(0);
  await assertFrame(part(scrolled, ".markdown-editor"));
  scroller.scrollTop = 0;

  // A caller-sized pane carries the frame at its own width.
  const sized = part(section, "[data-variant='sized']");
  await assertFrame(part(sized, ".markdown-editor"));
  await expect(box(part(sized, "textarea.editor-content")).width).toBeCloseTo(
    240,
    1,
  );
  await expect(box(part(sized, ".editor-frame")).width).toBeCloseTo(240, 1);

  await assertInsets(part(tabbed, "textarea.editor-content"), field);
  await assertInsets(
    part(part(section, "[data-variant='preview']"), "div.editor-content"),
    field,
  );

  // The preview checkbox is a mark beside its label.
  const switched = part(section, "[data-variant='checkbox']");
  const checkbox = part(switched, ".preview-switch > input");
  const label = part(switched, ".preview-switch > label");
  await expect(box(label).left - box(checkbox).right).toBeCloseTo(mark, 1);

  // The toolbar strip and the preview switch own the compact surface insets.
  const inline = resolve(
    section,
    "var(--ds-spacing-inset-surface-compact-inline)",
  );
  const block = resolve(
    section,
    "var(--ds-spacing-inset-surface-compact-block)",
  );
  for (const strip of [
    part(tabbed, ".toolbar"),
    part(switched, ".toolbar"),
    part(switched, ".preview-switch"),
  ]) {
    const style = getComputedStyle(strip);
    await expect(px(style.paddingInlineStart)).toBeCloseTo(inline, 1);
    await expect(px(style.paddingInlineEnd)).toBeCloseTo(inline, 1);
    await expect(px(style.paddingBlockStart)).toBeCloseTo(block, 1);
    await expect(px(style.paddingBlockEnd)).toBeCloseTo(block, 1);
  }
};

const meta = {
  title: "MarkdownEditor/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** Distinct type and inset values that no tier uses. */
const testType = {
  "--ds-typography-body-font-size": "15px",
  "--ds-typography-body-line-height": "28px",
  "--ds-spacing-control-inset": "3px",
};

const assertTypeTier = async (section: HTMLElement) => {
  const size = resolve(section, "var(--ds-typography-body-font-size)");
  const line = resolve(section, "var(--ds-typography-body-line-height)");
  const written = part(section, "[data-variant='write'] .markdown-editor");
  const previewed = part(section, "[data-variant='preview'] .markdown-editor");
  const seat = resolve(written, "var(--ds-control-padding-block)");
  await expect(seat).toBeGreaterThan(0);
  // The editor's text, in both modes, and the preview switch label are in
  // the tier's root type; the text sits on the control seat with no layout
  // border.
  for (const content of [
    part(written, "textarea.editor-content"),
    part(previewed, "div.editor-content"),
  ]) {
    const style = getComputedStyle(content);
    await expect(px(style.fontSize)).toBeCloseTo(size, 1);
    await expect(px(style.lineHeight)).toBeCloseTo(line, 1);
    await expect(px(style.paddingBlockStart)).toBeCloseTo(seat, 1);
    await expect(px(style.paddingBlockEnd)).toBeCloseTo(seat, 1);
    for (const side of [
      "borderTopWidth",
      "borderRightWidth",
      "borderBottomWidth",
      "borderLeftWidth",
    ] as const)
      await expect(px(style[side])).toBe(0);
  }
  const label = part(
    section,
    "[data-variant='switch'] .preview-switch > label",
  );
  await expect(px(getComputedStyle(label).fontSize)).toBeCloseTo(size, 1);
  // The selected tab still opens into the editor.
  const selected = part(written, ".view-mode-tabs > .tab.selected");
  await expect(box(selected).bottom).toBeCloseTo(
    box(part(written, ".top-bar")).bottom,
    1,
  );
};

/**
 * The editor's text, written or previewed, takes the tier's root type and
 * the control seat, with a paint-only frame; the preview switch label is
 * in the root type too. The check then repeats with a type size, line height
 * and control inset that no tier uses.
 */
export const TierType: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section
          className={tier}
          data-type-tier={tier}
          key={tier}
          style={{ display: "grid", gap: "1rem", maxInlineSize: "48rem" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <div data-variant="write">
            <MarkdownEditor
              id={`${tier}-write`}
              rows={3}
              defaultValue="Editor text aligns with body text."
            />
          </div>
          <div data-variant="preview">
            <MarkdownEditor
              id={`${tier}-preview`}
              editMode="preview"
              defaultValue="Previewed text aligns with body text."
            />
          </div>
          <div data-variant="switch">
            <MarkdownEditor
              id={`${tier}-switch`}
              rows={3}
              previewSwitchMode="checkbox"
            />
          </div>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-type-tier]"),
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

/**
 * The line boxes of the first non-blank text node from `start` on, from its
 * first non-space character.
 */
const textRects = (start: Node | null) => {
  let node = start;
  while (
    node &&
    (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim())
  )
    node = node.nextSibling;
  if (!node) throw new Error("Missing item text");
  const data = node.textContent ?? "";
  const range = document.createRange();
  range.setStart(node, data.length - data.trimStart().length);
  range.setEnd(node, data.length);
  return [...range.getClientRects()].filter((rect) => rect.width > 0);
};

const assertTaskTier = async (section: HTMLElement) => {
  const mark = resolve(section, "var(--ds-spacing-mark)");
  const size = resolve(section, "var(--ds-typography-body-font-size)");
  const preview = part(section, "div.editor-content");
  const tasks = [...preview.querySelectorAll<HTMLElement>("li.task-list-item")];
  await expect(tasks.length).toBeGreaterThan(3);
  await expect(preview.querySelector("ol.contains-task-list")).not.toBeNull();
  await expect(preview.querySelector("ul.contains-task-list")).not.toBeNull();
  for (const task of tasks) {
    const list = task.parentElement as HTMLElement;
    const plain = part(
      list.parentElement ?? preview,
      `${list.tagName.toLowerCase()}:not(.contains-task-list) > li`,
    );
    const keyline = textRects(plain.firstChild)[0].left;
    const checkbox = part(task, ":scope > input[type='checkbox']");
    const lines = textRects(checkbox.nextSibling);
    // The checkbox is a body-sized mark, one mark gap before the text.
    await expect(box(checkbox).width).toBeCloseTo(size, 1);
    await expect(box(checkbox).height).toBeCloseTo(size, 1);
    await expect(lines[0].left - box(checkbox).right).toBeCloseTo(mark, 1);
    // The hang is derived, so every line of the item text keeps the list's
    // text keyline, and the checkbox sits centred on the first line.
    for (const line of lines) await expect(line.left).toBeCloseTo(keyline, 1);
    // The first line box: a definite line height centres on the item's top
    // line; a normal one falls back to the glyph box.
    const lineHeight = px(getComputedStyle(task).lineHeight);
    const firstLineCentre = Number.isNaN(lineHeight)
      ? lines[0].top + lines[0].height / 2
      : box(task).top + lineHeight / 2;
    await expect(box(checkbox).top + box(checkbox).height / 2).toBeCloseTo(
      firstLineCentre,
      1,
    );
  }
};

const taskMarkdown = [
  "- A plain item",
  "",
  "* [ ] An open task",
  "* [x] A done task whose label is long enough to wrap onto a second line",
  "",
  "1) A plain ordered item",
  "",
  "1. [ ] An ordered task whose label wraps onto the next line and keeps going through another clause",
  "2. [x] Another ordered task",
].join("\n");

/**
 * A task list's checkbox is a mark one mark gap before its text, hung into
 * the list indent by its own size plus that gap, so task text keeps the
 * list's text keyline. The check then repeats with a mark gap that no tier
 * uses.
 */
export const TaskList: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section
          className={tier}
          data-task-tier={tier}
          key={tier}
          style={{ maxInlineSize: "18rem" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <MarkdownEditor
            id={`${tier}-tasks`}
            editMode="preview"
            defaultValue={taskMarkdown}
          />
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-task-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    for (const section of sections) await assertTaskTier(section);
    for (const section of sections)
      section.style.setProperty("--ds-spacing-mark", "11px");
    try {
      for (const section of sections) await assertTaskTier(section);
    } finally {
      for (const section of sections)
        section.style.removeProperty("--ds-spacing-mark");
    }
  },
};

/**
 * Toolbar buttons are icon-only squares of the control seat, one inline item
 * gap apart. View tabs follow the Tabs construction. The editor keeps the
 * field inline inset, and the preview checkbox sits one mark gap from its
 * label. Each check then repeats with distinct role values that no tier uses.
 */
const assertWrapTier = async (section: HTMLElement) => {
  const itemBlock = resolve(section, "var(--ds-spacing-item-block)");
  const itemInline = resolve(section, "var(--ds-spacing-item-inline)");
  const toolbar = part(section, ".toolbar");
  const items = [...toolbar.children];
  const rows = [...new Set(items.map((item) => Math.round(box(item).top)))];
  await expect(rows.length).toBeGreaterThan(1);
  const first = items.filter((item) => Math.round(box(item).top) === rows[0]);
  const second = items.find((item) => Math.round(box(item).top) === rows[1]);
  await expect(second).toBeDefined();
  const bottom = Math.max(...first.map((item) => box(item).bottom));
  // Wrapped rows are block peers; items within a row are inline peers.
  await expect(box(second as Element).top - bottom).toBeCloseTo(itemBlock, 1);
  const gaps = first
    .slice(1)
    .map((item, index) => box(item).left - box(first[index]).right);
  await expect(gaps.length).toBeGreaterThan(0);
  for (const gap of gaps) await expect(gap).toBeCloseTo(itemInline, 1);
};

/**
 * Wrapped toolbar rows sit one block item gap apart while items in a row sit
 * one inline item gap apart. The check repeats with distinct values.
 */
export const WrappedToolbar: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section
          className={tier}
          data-wrap-tier={tier}
          key={tier}
          style={{ inlineSize: "420px" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <MarkdownEditor id={`${tier}-wrap`} rows={3} />
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-wrap-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    for (const section of sections) await assertWrapTier(section);
    for (const section of sections)
      for (const [name, value] of Object.entries(testRoles))
        section.style.setProperty(name, value);
    try {
      for (const section of sections) await assertWrapTier(section);
    } finally {
      for (const section of sections)
        for (const name of Object.keys(testRoles))
          section.style.removeProperty(name);
    }
  },
};

export const Relationships: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section
          className={tier}
          data-editor-tier={tier}
          key={tier}
          style={{ display: "grid", gap: "1rem", maxInlineSize: "48rem" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <div data-variant="tabs">
            <MarkdownEditor id={`${tier}-tabs`} rows={3} />
          </div>
          <div data-variant="preview">
            <MarkdownEditor
              id={`${tier}-preview`}
              editMode="preview"
              defaultValue="Preview text"
            />
          </div>
          <div data-variant="scrolled">
            <MarkdownEditor
              id={`${tier}-scrolled`}
              rows={3}
              defaultValue={Array.from(
                { length: 30 },
                (_, n) => `Line ${n}`,
              ).join("\n")}
            />
          </div>
          <div data-variant="checkbox">
            <MarkdownEditor
              id={`${tier}-checkbox`}
              rows={3}
              previewSwitchMode="checkbox"
            />
          </div>
          <div data-variant="sized">
            <MarkdownEditor
              id={`${tier}-sized`}
              rows={3}
              textareaStyle={{ width: 240 }}
            />
          </div>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-editor-tier]"),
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
