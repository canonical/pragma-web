/** A story's `label` input reaches the part it shows, whose name it sets. */

import { composeStories } from "@storybook/react-vite";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import * as actionBarStories from "../../lib/pattern/DataViews/common/controls/DataViewsActionBar/DataViewsActionBar.stories.js";
import * as savedViewsStories from "../../lib/pattern/DataViews/common/controls/DataViewsSavedViews/DataViewsSavedViews.stories.js";
import * as sortPanelStories from "../../lib/pattern/DataViews/common/controls/DataViewsSortPanel/DataViewsSortPanel.stories.js";
import * as dataChartWithTableStories from "../../lib/pattern/DataViews/common/renderers/DataChartWithTable/DataChartWithTable.stories.js";

// With nothing selected there is no action bar to name.
const { NothingSelected: _nothingSelected, ...actionBars } =
  composeStories(actionBarStories);

/** The stories whose part is a group, or a region, that `label` names. */
const NAMED = {
  ActionBar: { role: "group", stories: actionBars },
  SavedViews: { role: "group", stories: composeStories(savedViewsStories) },
  SortPanel: { role: "region", stories: composeStories(sortPanelStories) },
  DataChartWithTable: {
    role: "group",
    stories: composeStories(dataChartWithTableStories),
  },
};

describe("a label arg names its part", () => {
  for (const [part, { role, stories }] of Object.entries(NAMED)) {
    for (const [name, Story] of Object.entries(stories)) {
      it(`${part} ${name}`, async () => {
        render(<Story label="Changed" />);
        expect(
          await screen.findByRole(role, { name: "Changed" }),
        ).toBeInTheDocument();
      });
    }
  }
});
