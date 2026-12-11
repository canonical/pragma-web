/**
 * The server-backed stories behave as their play functions say, run against
 * the same mock endpoints Storybook serves them: each story runs through its
 * own loaders, decorators and args, the handlers are the only thing
 * answering its requests, and a request nothing answers fails the story.
 */

import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import { render, waitFor, within } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterAll, describe, expect, it } from "vitest";
import preview from "../../../.storybook/preview.js";
import {
  FACETED_FILTER_STORIES,
  serveMockApi,
} from "../../../testing/index.js";
import * as graphqlStories from "../../docs/data-sources/Graphql.stories.js";
import * as restStories from "../../docs/data-sources/Rest.stories.js";
import * as filtersStories from "../../lib/pattern/DataViews/common/controls/DataViewsFilters/DataViewsFilters.stories.js";
import {
  createGraphQLHandlers,
  createRestHandlers,
} from "../../storybook/machines/api/index.js";
import {
  readPaginationSummary,
  SERVER_BACKED_PARTS,
} from "../../storybook/machines/index.js";

// The package's own preview, as Storybook applies it. Setting it also brings
// Storybook's core annotations, which bind each play function's `canvas`.
setProjectAnnotations([preview]);

// Storybook's MSW addon serves the stories' handlers through a service
// worker, which jsdom lacks: msw/node answers the same handlers here instead.
serveMockApi([...createRestHandlers(), ...createGraphQLHandlers()]);

/** Each story file's composed stories, by the endpoint they reach. */
const endpoints = {
  "REST API": composeStories(restStories),
  "GraphQL API": composeStories(graphqlStories),
};

/**
 * Render a story without its play, as a reader first sees it once its first
 * page has answered, and return queries over it alone: what a case checks of
 * the composition needs the parts, not the play's requests and clicks.
 */
const renderFirstPage = async (
  Story: ComponentType,
): Promise<ReturnType<typeof within>> => {
  const { container } = render(<Story />);
  const canvas = within(container);
  await waitFor(() =>
    expect(readPaginationSummary(canvas)).toHaveTextContent(/^Showing 1–5 /),
  );
  return canvas;
};

describe("server-backed stories behave", () => {
  describe("the filters' faceted stories behave", () => {
    for (const [name, Story] of Object.entries(
      composeStories(filtersStories),
    )) {
      if (FACETED_FILTER_STORIES.has(name)) {
        it(`Filters ${name}`, async () => {
          await Story.run();
        });
      }
    }
  });

  describe("the REST and GraphQL stories", () => {
    for (const [endpoint, stories] of Object.entries(endpoints)) {
      for (const [name, Story] of Object.entries(stories)) {
        it(`${endpoint} ${name}`, async () => {
          await Story.run();
        });
      }
    }

    // The "Show code" panel spells these parts; the screen must be what it says.
    it("renders the parts its composition text names", async () => {
      const { searchLabel, tableLabel, sizes } = SERVER_BACKED_PARTS;
      // The fields are named by the collection's labels.
      const labels = {
        status: "Status",
        cores: "Cores",
        name: "Host",
        region: "Region",
        owner: "Owner",
      };
      const rest = await renderFirstPage(endpoints["REST API"].Answered);
      expect(rest.getByLabelText(searchLabel)).toBeInTheDocument();
      expect(rest.getByRole("table", { name: tableLabel })).toBeInTheDocument();
      expect(
        rest.getByRole("group", { name: `${labels.status} is any of` }),
      ).toBeInTheDocument();
      expect(rest.getByLabelText(`${labels.cores} from`)).toBeInTheDocument();
      expect(
        rest.getByLabelText(`${labels.name} contains`),
      ).toBeInTheDocument();
      expect(
        rest.getByLabelText(`${labels.region} contains`),
      ).toBeInTheDocument();
      const pageSizes = within(rest.getByLabelText("Machines per page"));
      for (const size of sizes) {
        expect(
          pageSizes.getByRole("option", { name: String(size) }),
        ).toBeInTheDocument();
      }
      // Only this endpoint looks through the owner, so only it names its input.
      const graphql = await renderFirstPage(endpoints["GraphQL API"].Answered);
      expect(
        graphql.getByLabelText(`${labels.owner} contains`),
      ).toBeInTheDocument();
    });

    // A story's run removes the one before it; the last is removed by no later
    // one.
    afterAll(() => {
      document.body.innerHTML = "";
    });
  });
});
