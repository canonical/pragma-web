/**
 * On the server, a timeline is plain list markup carrying the events of the
 * URL's query, in its order, with native checkboxes: nothing a reader needs
 * scripts for. A source that cannot answer within the call renders pending.
 */

import {
  createArraySource,
  createDataViewsProvider,
  createRequestNavigation,
} from "@canonical/dataviews-core";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ACTIVITY_MAPPING,
  ACTIVITY_PAGE,
  activities,
} from "../../../../testing/activities.js";
import createActivityProvider from "../../../../testing/createActivityProvider.js";
import DataTimeline from "./DataTimeline.js";

describe("DataTimeline on the server", () => {
  it("draws the events of the URL's query, with native checkboxes and the dates written in the given zone", () => {
    const provider = createDataViewsProvider({
      collection: activities,
      source: createArraySource({
        rows: ACTIVITY_PAGE,
        collection: activities,
      }),
      navigation: createRequestNavigation({ url: "/activity?kind=push" }),
      facets: ["actor", "kind"],
    });
    provider.refresh();
    const markup = renderToString(
      <DataTimeline
        provider={provider}
        mapping={ACTIVITY_MAPPING}
        label="Activity"
        selectable
        dateTimeFormats={{ timeZone: "UTC" }}
      />,
    );
    expect(markup).toContain("push a-4");
    expect(markup).toContain("push a-5");
    expect(markup).not.toContain("comment a-1");
    expect(markup.indexOf("push a-4")).toBeLessThan(markup.indexOf("push a-5"));
    expect(markup).toMatch(/<input[^>]*type="checkbox"/u);
    expect(markup).toMatch(/datetime="2024-06-04T09:00:00Z"/iu);
    expect(markup).toMatch(/Jun 4, 2024, 9:00\sAM/u);
    expect(markup).not.toContain('role="tooltip"');
  });

  it("links show more to the window grown past the page", () => {
    const provider = createDataViewsProvider({
      collection: activities,
      source: createArraySource({
        rows: ACTIVITY_PAGE,
        collection: activities,
      }),
      navigation: createRequestNavigation({ url: "/activity?size=2" }),
      facets: ["actor", "kind"],
    });
    provider.refresh();
    const markup = renderToString(
      <DataTimeline
        provider={provider}
        mapping={ACTIVITY_MAPPING}
        label="Activity"
      />,
    );
    expect(markup).toMatch(
      /<a[^>]*href="\/activity\?[^"]*size=6[^"]*"[^>]*><span class="label">Show 3 more<\/span><\/a>/u,
    );
  });

  it("says it is loading where the source cannot answer within the call", () => {
    const { provider } = createActivityProvider();
    provider.refresh();
    const markup = renderToString(
      <DataTimeline
        provider={provider}
        mapping={ACTIVITY_MAPPING}
        label="Activity"
      />,
    );
    expect(markup).toContain('data-status="pending"');
    expect(markup).toContain('aria-busy="true"');
    expect(markup).not.toContain("<ol");
  });

  it("draws no control of its own: the query bar and the sort panel beside it edit the query", () => {
    const provider = createDataViewsProvider({
      collection: activities,
      source: createArraySource({
        rows: ACTIVITY_PAGE,
        collection: activities,
      }),
      navigation: createRequestNavigation({ url: "/activity?kind=push" }),
      facets: ["actor", "kind"],
    });
    provider.refresh();
    const markup = renderToString(
      <DataTimeline
        provider={provider}
        mapping={ACTIVITY_MAPPING}
        label="Activity"
      />,
    );
    expect(markup).not.toContain("<form");
    expect(markup).not.toContain("<details");
    expect(markup).not.toContain("<a ");
  });

  it("draws the count of events shown and the trailing node", () => {
    const provider = createDataViewsProvider({
      collection: activities,
      source: createArraySource({
        rows: ACTIVITY_PAGE,
        collection: activities,
      }),
      facets: ["actor", "kind"],
    });
    provider.refresh();
    const markup = renderToString(
      <DataTimeline
        provider={provider}
        mapping={ACTIVITY_MAPPING}
        label="Activity"
        trailing={<span>End of the log</span>}
      />,
    );
    expect(markup).toMatch(
      /<p class="showing" aria-live="polite">Showing 5 of 5 events<\/p>/u,
    );
    expect(markup).toMatch(/class="ds data-timeline has-trailing"/u);
    expect(markup).toMatch(
      /<div class="trailing"><span>End of the log<\/span><\/div><\/section>/u,
    );
  });
});
