/**
 * Every swept story has no axe violation once rendered or played. jsdom lays
 * nothing out, so contrast is left to a browser.
 */

import { installPopoverStandIn } from "@canonical/dataviews-core/testing";
import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import { render } from "@testing-library/react";
import { afterAll, beforeAll, describe, it } from "vitest";
import preview from "../../../.storybook/preview.js";
import {
  expectNoAxeViolations,
  FACETED_FILTER_STORIES,
  serveMockApi,
} from "../../../testing/index.js";
import * as graphqlStories from "../../docs/data-sources/Graphql.stories.js";
import * as restStories from "../../docs/data-sources/Rest.stories.js";
import * as compositionStories from "../../docs/guides/Composition.stories.js";
import * as filterButtonStories from "../../lib/component/FilterButton/FilterButton.stories.js";
import * as filterOptionsGridStories from "../../lib/component/FilterOptions/common/Grid/Grid.stories.js";
import * as filterOptionsStories from "../../lib/component/FilterOptions/FilterOptions.stories.js";
import * as queryChipStories from "../../lib/component/QueryChip/QueryChip.stories.js";
import * as queryInputStories from "../../lib/component/QueryInput/QueryInput.stories.js";
import * as queryChipsStories from "../../lib/group/QueryChips/QueryChips.stories.js";
import * as filtersStories from "../../lib/pattern/DataViews/common/controls/DataViewsFilters/DataViewsFilters.stories.js";
import * as queryBarNarrowStories from "../../lib/pattern/DataViews/common/controls/DataViewsQueryBar/DataViewsQueryBar.narrow.stories.js";
import * as queryBarQuickStories from "../../lib/pattern/DataViews/common/controls/DataViewsQueryBar/DataViewsQueryBar.quick.stories.js";
import * as queryBarStories from "../../lib/pattern/DataViews/common/controls/DataViewsQueryBar/DataViewsQueryBar.stories.js";
import * as panelStories from "../../lib/pattern/DataViews/common/controls/DataViewsSortPanel/DataViewsSortPanel.stories.js";
import * as dataCardsStories from "../../lib/pattern/DataViews/common/renderers/DataCards/DataCards.stories.js";
import * as dataChartStories from "../../lib/pattern/DataViews/common/renderers/DataChart/DataChart.stories.js";
import * as dataChartWithTableStories from "../../lib/pattern/DataViews/common/renderers/DataChartWithTable/DataChartWithTable.stories.js";
import * as tableStories from "../../lib/pattern/DataViews/common/renderers/DataTable/DataTable.stories.js";
import * as rootStories from "../../lib/pattern/DataViews/DataViews.stories.js";
import * as settingsStories from "../../lib/subcomponent/DataTableSettingsMenu/DataTableSettingsMenu.stories.js";
import createExampleHandlers from "../../storybook/machines/createExampleHandlers.js";

// The package's own preview, as Storybook applies it, so every story here
// renders with the parameters and annotations it has in Storybook.
setProjectAnnotations([preview]);

// Storybook's MSW addon serves the stories' handlers through a service
// worker, which jsdom lacks: msw/node answers the same handlers here instead.
serveMockApi(createExampleHandlers());

/** The composition's stories over a link the provider refused a clause of. */
const REFUSED_LINK_STORIES: ReadonlySet<string> = new Set([
  "LinkWithARefusedFilter",
  "LinkWithARefusedSort",
]);

/** The filters' stories checked once played: faceted, clearing a row, or the new operators. */
const PLAYED_FILTER_STORIES: ReadonlySet<string> = new Set([
  ...FACETED_FILTER_STORIES,
  "FurtherConjunctsApplied",
  "MoreFiltersPinned",
  "NewOperators",
  "ServerOptionsKept",
]);

const filters = Object.entries(composeStories(filtersStories));

const { WithoutScripts: ChipWithoutScripts, ...queryChips } =
  composeStories(queryChipStories);

const { WithoutScripts: ChipsWithoutScripts, ...queryChipGroups } =
  composeStories(queryChipsStories);

/** The stories checked as first rendered, by the part they show. */
const rendered = {
  DataViews: composeStories(rootStories),
  DataTable: composeStories(tableStories),
  SortPanel: composeStories(panelStories),
  Settings: composeStories(settingsStories),
  Filters: Object.fromEntries(
    filters.filter(([name]) => !PLAYED_FILTER_STORIES.has(name)),
  ),
  QueryChip: queryChips,
  QueryChips: queryChipGroups,
};

/** The stories checked once their play function has run, by part. */
const played = {
  "REST API": composeStories(restStories),
  "GraphQL API": composeStories(graphqlStories),
  DataCards: composeStories(dataCardsStories),
  DataChart: composeStories(dataChartStories),
  DataChartWithTable: composeStories(dataChartWithTableStories),
  FilterOptions: composeStories(filterOptionsStories),
  "FilterOptions Grid": composeStories(filterOptionsGridStories),
  // The server's markup, whose plays check what waits for scripts.
  QueryChip: { WithoutScripts: ChipWithoutScripts },
  QueryChips: { WithoutScripts: ChipsWithoutScripts },
  // The links with a refused clause, on a memory location and no mock API.
  Composition: Object.fromEntries(
    Object.entries(composeStories(compositionStories)).filter(([name]) =>
      REFUSED_LINK_STORIES.has(name),
    ),
  ),
  Filters: Object.fromEntries(
    filters.filter(([name]) => PLAYED_FILTER_STORIES.has(name)),
  ),
};

describe("stories have no axe violations", () => {
  for (const [part, stories] of Object.entries(rendered)) {
    for (const [name, Story] of Object.entries(stories)) {
      it(`${part} ${name}`, async () => {
        const { container } = render(<Story />);
        await expectNoAxeViolations(container);
      });
    }
  }

  for (const [part, stories] of Object.entries(played)) {
    for (const [name, Story] of Object.entries(stories)) {
      it(`${part} ${name}`, async () => {
        // A story's run removes the one before it; its own markup is in the
        // page until the next.
        await Story.run();
        await expectNoAxeViolations(document.body);
      });
    }
  }

  // The last story run is removed by no later one.
  afterAll(() => {
    document.body.innerHTML = "";
  });
});

describe("the query controls' played stories have no axe violations", () => {
  // The plays open native popovers and the sheet's modal dialog, which
  // jsdom does not have.
  let uninstall: () => void;
  beforeAll(() => {
    uninstall = installPopoverStandIn();
  });
  afterAll(() => {
    uninstall();
    document.body.innerHTML = "";
  });

  // Every story runs, so a new play cannot be left out.
  for (const [name, Story] of Object.entries(
    composeStories(queryInputStories),
  )) {
    it(`QueryInput ${name}`, async () => {
      await Story.run();
      await expectNoAxeViolations(document.body);
    });
  }

  // Each as first drawn, then once its play has run.
  for (const [name, Story] of [
    ...Object.entries(composeStories(queryBarStories)),
    ...Object.entries(composeStories(queryBarNarrowStories)).map(
      ([story, composed]) => [`Narrow ${story}`, composed] as const,
    ),
    ...Object.entries(composeStories(queryBarQuickStories)).map(
      ([story, composed]) => [`Quick filters ${story}`, composed] as const,
    ),
  ]) {
    it(`QueryBar ${name}`, async () => {
      const { container, unmount } = render(<Story />);
      await expectNoAxeViolations(container);
      unmount();
      await Story.run();
      await expectNoAxeViolations(document.body);
    });
  }

  for (const [name, Story] of Object.entries(
    composeStories(filterButtonStories),
  )) {
    it(`FilterButton ${name}`, async () => {
      await Story.run();
      await expectNoAxeViolations(document.body);
    });
  }
});
