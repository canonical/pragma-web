import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { NumberInput } from "../NumberInput/index.js";
import { PasswordInput } from "../PasswordInput/index.js";
import { PhoneInput } from "../PhoneInput/index.js";
import { TextInput } from "./TextInput.js";

const tiers = ["site", "docs", "app"] as const;
const tierLabels: Record<(typeof tiers)[number], string> = {
  site: "Sites",
  docs: "Documentation",
  app: "Applications",
};
const affixes = [
  ".input.text > .prefix",
  ".input.text > .suffix",
  ".input.number > .suffix",
  ".input.password > .reveal-toggle",
  ".input.phone > .country-select",
];

/** Resolves a length in the context of `host`. */
const resolve = (host: Element, value: string): number => {
  const probe = document.createElement("span");
  probe.style.cssText = `position:absolute;visibility:hidden;inline-size:${value}`;
  host.append(probe);
  const size = probe.getBoundingClientRect().width;
  probe.remove();
  return size;
};

/** The inline-start and inline-end padding of each affix in `host`. */
const insets = (host: Element): number[][] =>
  affixes.map((selector) => {
    const affix = host.querySelector(selector);
    if (!affix) throw new Error(`Missing ${selector}`);
    const style = getComputedStyle(affix);
    return [
      Number.parseFloat(style.paddingInlineStart),
      Number.parseFloat(style.paddingInlineEnd),
    ];
  });

const meta = {
  title: "subcomponents/TextInput/Spacing adoption",
  component: TextInput,
} satisfies Meta<typeof TextInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Prefix, suffix, the password reveal action and the phone country selector
 * are text owners inside the field chrome. Each takes the field inline inset
 * on both edges, as the input's own text does.
 */
export const AffixInsets: Story = {
  tags: ["!autodocs"],
  args: { name: "affix" },
  render: () => (
    <main style={{ display: "grid", gap: "1.5rem", padding: "1rem" }}>
      {tiers.map((tier) => (
        <section
          className={tier}
          data-affix-tier={tier}
          key={tier}
          style={{ display: "grid", gap: "0.5rem", maxInlineSize: "24rem" }}
        >
          <h2>{tierLabels[tier]}</h2>
          <TextInput name={`${tier}-domain`} prefix="https://" suffix=".com" />
          <NumberInput name={`${tier}-weight`} defaultValue={42} suffix="kg" />
          <PasswordInput name={`${tier}-password`} defaultValue="secret" />
          <PhoneInput
            name={`${tier}-phone`}
            value="+12025550123"
            onChange={() => undefined}
          />
        </section>
      ))}
    </main>
  ),
  play: async ({ canvasElement }) => {
    for (const tier of tiers) {
      const section = canvasElement.querySelector<HTMLElement>(
        `[data-affix-tier="${tier}"]`,
      );
      if (!section) throw new Error(`Missing ${tier} affixes`);
      const field = resolve(section, "var(--ds-spacing-field)");
      await expect(field).toBeGreaterThan(0);
      for (const pair of insets(section))
        for (const inset of pair) await expect(inset).toBeCloseTo(field, 1);
      // The stock field inset is 8px in every tier, so a distinct role value
      // proves each affix follows the role.
      section.style.setProperty("--ds-spacing-field", "13px");
      for (const pair of insets(section))
        for (const inset of pair) await expect(inset).toBeCloseTo(13, 1);
      section.style.removeProperty("--ds-spacing-field");
    }
  },
};
