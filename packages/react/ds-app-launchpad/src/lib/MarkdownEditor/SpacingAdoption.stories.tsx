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
};

const meta = {
  title: "MarkdownEditor/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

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
