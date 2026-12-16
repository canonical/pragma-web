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
import * as definitionsTreeStories from "../../lib/Definitions/common/DefinitionsFrame/common/DefinitionsTree/DefinitionsTree.stories.js";
import * as definitionsFrameStories from "../../lib/Definitions/common/DefinitionsFrame/DefinitionsFrame.stories.js";
import * as definitionsHomeStories from "../../lib/Definitions/common/DefinitionsHome/DefinitionsHome.stories.js";
import * as overviewCanvasStories from "../../lib/Definitions/common/DefinitionsOverview/common/OverviewCanvas/OverviewCanvas.stories.js";
import * as definitionsOverviewStories from "../../lib/Definitions/common/DefinitionsOverview/DefinitionsOverview.stories.js";
import * as termLinkStories from "../../lib/Definitions/common/TermLink/TermLink.stories.js";
import * as classInspectorStories from "../../lib/Definitions/common/TermPage/common/ClassInspector/ClassInspector.stories.js";
import * as neighbourhoodStories from "../../lib/Definitions/common/TermPage/common/Neighbourhood/Neighbourhood.stories.js";
import * as propertyInspectorStories from "../../lib/Definitions/common/TermPage/common/PropertyInspector/PropertyInspector.stories.js";
import * as termPageStories from "../../lib/Definitions/common/TermPage/TermPage.stories.js";
import * as termTargetStories from "../../lib/Definitions/common/TermTarget/TermTarget.stories.js";
import * as entityArticleStories from "../../lib/EntityLens/common/EntityArticle/EntityArticle.stories.js";
import * as entityFactsStories from "../../lib/EntityLens/common/EntityFacts/EntityFacts.stories.js";
import * as entityViewsNavStories from "../../lib/EntityLens/common/EntityItem/common/EntityViewsNav/EntityViewsNav.stories.js";
import * as entityItemStories from "../../lib/EntityLens/common/EntityItem/EntityItem.stories.js";
import * as entityCardsStories from "../../lib/EntityLens/common/EntityList/common/EntityCollection/common/EntityCards/EntityCards.stories.js";
import * as entityLabelStories from "../../lib/EntityLens/common/EntityList/common/EntityCollection/common/EntityLabel/EntityLabel.stories.js";
import * as entityCollectionStories from "../../lib/EntityLens/common/EntityList/common/EntityCollection/EntityCollection.stories.js";
import * as entityPagerStories from "../../lib/EntityLens/common/EntityList/common/EntityPager/EntityPager.stories.js";
import * as entityListStories from "../../lib/EntityLens/common/EntityList/EntityList.stories.js";
import * as entitySectionsStories from "../../lib/EntityLens/common/EntitySections/EntitySections.stories.js";
import * as pageHeaderStories from "../../lib/PageHeader/PageHeader.stories.js";
import * as proseStories from "../../lib/Prose/Prose.stories.js";
import * as rowStories from "../../lib/Row/Row.stories.js";
import * as searchPageStories from "../../lib/SearchPage/SearchPage.stories.js";
import "../stubReactFlowGlobals.js";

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
  DefinitionsFrame: composeStories(definitionsFrameStories),
  DefinitionsTree: composeStories(definitionsTreeStories),
  DefinitionsHome: composeStories(definitionsHomeStories),
  DefinitionsOverview: composeStories(definitionsOverviewStories),
  OverviewCanvas: composeStories(overviewCanvasStories),
  TermLink: composeStories(termLinkStories),
  TermPage: composeStories(termPageStories),
  ClassInspector: composeStories(classInspectorStories),
  Neighbourhood: composeStories(neighbourhoodStories),
  PropertyInspector: composeStories(propertyInspectorStories),
  TermTarget: composeStories(termTargetStories),
  EntityArticle: composeStories(entityArticleStories),
  EntityFacts: composeStories(entityFactsStories),
  EntityItem: composeStories(entityItemStories),
  EntityViewsNav: composeStories(entityViewsNavStories),
  EntityList: composeStories(entityListStories),
  EntityCollection: composeStories(entityCollectionStories),
  EntityCards: composeStories(entityCardsStories),
  EntityLabel: composeStories(entityLabelStories),
  EntityPager: composeStories(entityPagerStories),
  EntitySections: composeStories(entitySectionsStories),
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
