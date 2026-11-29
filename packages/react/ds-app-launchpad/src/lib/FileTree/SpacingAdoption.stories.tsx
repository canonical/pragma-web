import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { FileTree } from "./index.js";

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
  }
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
              <FileTree.File name="beta.ts" />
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
