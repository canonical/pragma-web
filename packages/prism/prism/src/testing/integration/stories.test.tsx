/**
 * Every story renders its thing, once the graph has answered, with no axe
 * violation. jsdom lays nothing out, so contrast is left to a browser, where
 * the design system's tokens set it.
 */

import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import { render, waitFor } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import preview from "../../../.storybook/preview.js";
import * as cardStories from "../../lib/Card/Card.stories.js";
import * as chipStories from "../../lib/Chip/Chip.stories.js";
import * as pageHeaderStories from "../../lib/PageHeader/PageHeader.stories.js";
import * as proseStories from "../../lib/Prose/Prose.stories.js";
import * as rowStories from "../../lib/Row/Row.stories.js";
import * as searchPageStories from "../../lib/SearchPage/SearchPage.stories.js";

setProjectAnnotations([preview]);

/**
 * The WCAG 2 A and AA rules that markup alone can prove, and axe's best
 * practices, such as a heading that has text, without those about a whole
 * page: a story is a fragment, with no landmarks of its own.
 */
const RULES: axe.RunOptions = {
  runOnly: {
    type: "tag",
    values: [
      "wcag2a",
      "wcag2aa",
      "wcag21a",
      "wcag21aa",
      "wcag22aa",
      "best-practice",
    ],
  },
  rules: {
    "color-contrast": { enabled: false },
    region: { enabled: false },
    "landmark-one-main": { enabled: false },
    "page-has-heading-one": { enabled: false },
  },
};

const parts = {
  Chip: composeStories(chipStories),
  Row: composeStories(rowStories),
  Card: composeStories(cardStories),
  PageHeader: composeStories(pageHeaderStories),
  Prose: composeStories(proseStories),
  SearchPage: composeStories(searchPageStories),
};

describe("stories", () => {
  for (const [part, stories] of Object.entries(parts)) {
    for (const [name, Story] of Object.entries(stories)) {
      it(`${part} ${name} renders with no axe violation`, async () => {
        const { container } = render(<Story />);

        await waitFor(() => {
          expect(container.textContent).not.toMatch(/Loading|Searching…/);
        });
        expect(container.textContent).not.toBe("");

        const { violations } = await axe.run(container, RULES);
        expect(
          violations.map((violation: axe.Result) => ({
            rule: violation.id,
            targets: violation.nodes.map((node: axe.NodeResult) =>
              node.target.join(" "),
            ),
          })),
        ).toEqual([]);
      });
    }
  }
});
