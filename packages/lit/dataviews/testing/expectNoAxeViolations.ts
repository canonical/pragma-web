import axe from "axe-core";
import { expect } from "vitest";

/** WCAG 2.2 A and AA, less the contrast rule, which needs a layout. */
const RULES: axe.RunOptions = {
  runOnly: {
    type: "tag",
    values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
  },
  rules: { "color-contrast": { enabled: false } },
};

/**
 * Check a page against the accessibility rules a machine can check, through
 * every shadow root in it.
 *
 * @param element - What holds the page.
 * @throws By the assertion, naming each rule broken and where.
 */
export default async function expectNoAxeViolations(
  element: Element,
): Promise<void> {
  const results = await axe.run(element, RULES);
  expect(
    results.violations.map((violation) => ({
      rule: violation.id,
      targets: violation.nodes.map((node) => node.target.join(" ")),
    })),
  ).toEqual([]);
}
