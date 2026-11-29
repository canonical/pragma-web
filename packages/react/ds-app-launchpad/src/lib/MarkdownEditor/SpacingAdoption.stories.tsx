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
    ] as const)
      await expect(px(style[side])).toBe(0);
  }
  const selected = part(tabbed, ".view-mode-tabs > .tab.selected");
  await expect(box(selected).bottom).toBeCloseTo(
    box(part(tabbed, ".top-bar")).bottom,
    1,
  );

  const textarea = part(tabbed, "textarea.editor-content");
  await expect(px(getComputedStyle(textarea).paddingInlineStart)).toBeCloseTo(
    field,
    1,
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
  const plain = part(preview, "ul:not(.contains-task-list) > li");
  const keyline = textRects(plain.firstChild)[0].left;
  const tasks = [...preview.querySelectorAll<HTMLElement>("li.task-list-item")];
  await expect(tasks.length).toBeGreaterThan(1);
  for (const task of tasks) {
    const checkbox = part(task, ":scope > input[type='checkbox']");
    const lines = textRects(checkbox.nextSibling);
    // The checkbox is a body-sized mark, one mark gap before the text.
    await expect(box(checkbox).width).toBeCloseTo(size, 1);
    await expect(box(checkbox).height).toBeCloseTo(size, 1);
    await expect(lines[0].left - box(checkbox).right).toBeCloseTo(mark, 1);
    // The hang is derived, so every line of the item text keeps the list's
    // text keyline, and the checkbox sits centred on the first line.
    for (const line of lines) await expect(line.left).toBeCloseTo(keyline, 1);
    await expect(box(checkbox).top + box(checkbox).height / 2).toBeCloseTo(
      lines[0].top + lines[0].height / 2,
      0,
    );
  }
};

const taskMarkdown = [
  "- A plain item",
  "",
  "* [ ] An open task",
  "* [x] A done task whose label is long enough to wrap onto a second line",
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
          <div data-variant="checkbox">
            <MarkdownEditor
              id={`${tier}-checkbox`}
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
