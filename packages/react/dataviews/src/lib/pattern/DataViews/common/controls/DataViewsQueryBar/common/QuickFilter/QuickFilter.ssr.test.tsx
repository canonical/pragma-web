import { createRecordingNavigation } from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  createQuickFilterProvider,
  QuickFilterHost,
} from "../../../../../../../../../testing/index.js";
import DataViews from "../../../../../Provider.js";
import QuickFilter from "./QuickFilter.js";
import type { QuickFilterProps } from "./types.js";

/** One quick filter as the server renders it. */
const renderFilter = (
  field: string,
  arrangement: QuickFilterProps["filter"]["arrangement"],
  href: string | null,
): string => {
  const provider = createQuickFilterProvider(
    href === null
      ? { query: "status=ready&q=web" }
      : { navigation: createRecordingNavigation({ href }).navigation },
  );
  return renderToString(
    <DataViews provider={provider}>
      <QuickFilterHost fields={[{ field, arrangement }]}>
        {(filter, filters) => (
          <QuickFilter
            key={filter.field}
            filter={filter}
            filters={filters}
            hasHref={href !== null}
          />
        )}
      </QuickFilterHost>
    </DataViews>,
  );
};

describe("QuickFilter SSR", () => {
  it("renders each word as a link to the query with its condition set or removed", () => {
    const html = renderFilter(
      "status",
      "words",
      "/hosts?status=ready&pool=pool-01&q=web",
    );
    expect(html).toMatch(
      /<a class="word" href="\/hosts\?pool=pool-01&amp;status=deployed&amp;q=web[^"]*">deployed<\/a>/,
    );
    expect(html).toMatch(/href="\/hosts\?[^"]*" aria-current="true">ready</);
    // All keeps the other field and the search.
    expect(html).toMatch(
      /<a class="word" href="\/hosts\?pool=pool-01&amp;q=web[^"]*">All</,
    );
  });

  it("renders the words inert in memory, the current one still marked", () => {
    const html = renderFilter("status", "words", null);
    expect(html).not.toContain("<a ");
    expect(html).toMatch(/<span class="word" aria-current="true">ready/);
  });

  it("renders no search before scripts, which it needs", () => {
    const html = renderFilter("pool", "button", "/hosts");
    expect(html).toContain('name="pool"');
    expect(html).not.toContain('role="searchbox"');
  });

  it("renders the panel as a GET form with Apply at an address, and controls without names in memory", () => {
    const linked = renderFilter(
      "status",
      "button",
      "/hosts?status=ready&q=web",
    );
    expect(linked).toMatch(/<form [^>]*method="get"/);
    expect(linked).toContain('name="status"');
    expect(linked).toContain(">Apply<");
    const inert = renderFilter("status", "button", null);
    expect(inert).not.toContain("<form");
    expect(inert).not.toMatch(/<input[^>]* name=/);
    expect(inert).toContain('popover="auto"');
  });
});
