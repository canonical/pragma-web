import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { TextareaInput } from "./TextareaInput.js";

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

/** The control seat's block padding, resolved with the tier's body metrics. */
const seat = (host: Element): number => {
  const probe = document.createElement("div");
  probe.className = "ds spacing-control-seat-metrics";
  probe.style.cssText =
    "display:block;position:absolute;visibility:hidden;font-size:var(--ds-typography-body-font-size);line-height:var(--ds-typography-body-line-height);inline-size:var(--ds-control-padding-block)";
  host.append(probe);
  const size = probe.getBoundingClientRect().width;
  probe.remove();
  return size;
};

const assertTier = async (section: HTMLElement) => {
  const padding = seat(section);
  const line = resolve(section, "var(--ds-typography-body-line-height)");
  const baseline = resolve(section, "var(--ds-spacing-baseline)");
  await expect(padding).toBeGreaterThan(0);
  for (const [selector, lines] of [
    ["[data-rows='3']", 3],
    ["[data-rows='default']", 5],
  ] as const) {
    const textarea = section.querySelector<HTMLTextAreaElement>(selector);
    if (!textarea) throw new Error(`Missing ${selector}`);
    const style = getComputedStyle(textarea);
    await expect(Number.parseFloat(style.paddingBlockStart)).toBeCloseTo(
      padding,
      1,
    );
    await expect(Number.parseFloat(style.paddingBlockEnd)).toBeCloseTo(
      padding,
      1,
    );
    await expect(Number.parseFloat(style.borderBlockEndWidth)).toBe(0);
    // The block-end stroke is painted: an inset shadow in normal colours, a
    // border image in forced colours, and focus repaints it.
    const forced = window.matchMedia("(forced-colors: active)").matches;
    const stroke = (current: CSSStyleDeclaration) =>
      forced ? current.borderImageSource : current.boxShadow;
    if (forced) await expect(style.borderImageSource).toMatch(/gradient/);
    else
      await expect(
        style.boxShadow
          .split(/,(?![^(]*\))/)
          .some(
            (layer) =>
              layer.includes("inset") &&
              !/rgba\([^)]*,\s*0\)/.test(layer) &&
              /\)\s+0px\s+-[\d.]+px/.test(layer),
          ),
      ).toBe(true);
    const rest = stroke(style);
    textarea.focus();
    try {
      await expect(stroke(getComputedStyle(textarea))).not.toBe(rest);
    } finally {
      textarea.blur();
    }
    // Each line adds one whole body line, and the occupied size closes on the
    // baseline grid.
    const height = textarea.getBoundingClientRect().height;
    await expect(height).toBeCloseTo(lines * line + 2 * padding, 1);
    const occupied = height + Number.parseFloat(style.marginBlockEnd);
    await expect(occupied / baseline).toBeCloseTo(
      Math.round(occupied / baseline),
      2,
    );
  }
};

const meta = {
  title: "subcomponents/TextareaInput/Spacing adoption",
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A textarea takes the control seat on both block edges; each further line
 * adds one whole body line, and the default box holds five lines. The check
 * then repeats with a control inset that no tier uses.
 */
export const ControlSeat: Story = {
  tags: ["!autodocs"],
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section
          className={tier}
          data-textarea-tier={tier}
          key={tier}
          style={{ display: "grid", gap: "0.5rem", maxInlineSize: "24rem" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <TextareaInput
            name={`${tier}-three`}
            rows={3}
            style={{ minBlockSize: 0 }}
            data-rows="3"
          />
          <TextareaInput name={`${tier}-default`} data-rows="default" />
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    await canvasElement.ownerDocument.fonts.ready;
    const sections = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-textarea-tier]"),
    ];
    await expect(sections).toHaveLength(tiers.length);
    for (const section of sections) await assertTier(section);
    for (const section of sections)
      section.style.setProperty("--ds-spacing-control-inset", "3px");
    try {
      for (const section of sections) await assertTier(section);
    } finally {
      for (const section of sections)
        section.style.removeProperty("--ds-spacing-control-inset");
    }
  },
};
