import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import FieldError from "./Error.js";

const tiers = ["site", "docs", "app"] as const;
const tierLabels: Record<(typeof tiers)[number], string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
};

const message =
  "This value is not valid. Enter a name that starts with a letter and uses only letters, numbers and hyphens.";

const box = (element: Element) => element.getBoundingClientRect();

/** The line boxes of a field error's message text. */
const textLines = (error: HTMLElement) => {
  const node = [...error.childNodes].find(
    (child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim(),
  );
  if (!node) throw new Error("Missing message text");
  const range = document.createRange();
  range.selectNodeContents(node);
  return [...range.getClientRects()].filter((rect) => rect.width > 0);
};

const assertTier = async (section: HTMLElement) => {
  const error = section.querySelector<HTMLElement>(".ds.field-error");
  const icon = error?.querySelector<HTMLElement>(":scope > .ds.icon");
  if (!error || !icon) throw new Error("Missing field error or icon");
  const lines = textLines(error);
  // The message wraps, and every line starts on the text's keyline, one
  // icon and its gap in from the field edge where the icon sits.
  await expect(lines.length).toBeGreaterThan(1);
  const [first] = lines;
  if (!first) throw new Error("Missing first line");
  const gap = Number.parseFloat(getComputedStyle(icon).marginInlineEnd);
  await expect(box(icon).left).toBeCloseTo(box(error).left, 1);
  await expect(first.left).toBeCloseTo(box(icon).right + gap, 1);
  for (const line of lines) await expect(line.left).toBeCloseTo(first.left, 1);
};

const meta = {
  title: "subcomponents/Field.Error/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A wrapped error message keeps its text keyline: the icon hangs before the
 * first line, and later lines start where the first line's text does. The
 * check then repeats with an icon size that no tier uses.
 */
export const WrappedMessage: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section
          className={tier}
          data-error-tier={tier}
          key={tier}
          style={{ maxInlineSize: "16rem" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <FieldError>{message}</FieldError>
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-error-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    for (const section of sections) await assertTier(section);
    for (const section of sections)
      section.style.setProperty("--icon-size", "21px");
    try {
      for (const section of sections) await assertTier(section);
    } finally {
      for (const section of sections)
        section.style.removeProperty("--icon-size");
    }
  },
};
