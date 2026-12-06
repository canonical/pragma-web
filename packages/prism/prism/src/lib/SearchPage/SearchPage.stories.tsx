import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactElement } from "react";
import { GraphSite } from "../../testing/graph/index.js";
import { lenses } from "../../testing/siteRoutes.js";
import SearchPage from "./SearchPage.js";

function SearchAt({ url }: { readonly url: string }): ReactElement {
  return (
    <GraphSite url={url}>
      <div className="grid intrinsic">
        <SearchPage graph items={lenses} />
      </div>
    </GraphSite>
  );
}

const meta = {
  title: "Search/SearchPage",
  component: SearchAt,
  args: { url: "/search?q=button" },
} satisfies Meta<typeof SearchAt>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The things found in the graph, each drawn as a row. */
export const ThingsFound: Story = {};

/** A query that finds a lens and a thing. */
export const LensesAndThings: Story = { args: { url: "/search?q=co" } };

/** A query nothing matches. */
export const NothingFound: Story = { args: { url: "/search?q=zebra" } };
