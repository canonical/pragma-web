import { createPage } from "@canonical/dataviews-core";
import { readProviderHost } from "@canonical/dataviews-core/bindings";
import {
  buildMachine,
  createMachineProvider,
  createRecordingNavigation,
  createStandInViewStore,
} from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DataViewsPagination } from "../../pattern/DataViews/common/controls/DataViewsPagination/index.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("DataViewsPagination SSR", () => {
  it("renders on the server, claiming nothing before results", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { provider } = createMachineProvider();
    const html = renderToString(<DataViewsPagination provider={provider} />);
    expect(html).toContain('aria-label="Pagination"');
    expect(html).toContain("Items per page");
    // No count yet, so no total and an empty summary.
    expect(html).not.toContain('class="total"');
    expect(html).toMatch(/class="summary"[^>]*><\/span>/);
    expect(error).not.toHaveBeenCalled();
  });

  it("leaves its root unmarked until the page hydrates", () => {
    const { provider } = createMachineProvider();
    expect(
      renderToString(<DataViewsPagination provider={provider} />),
    ).not.toContain("data-hydrated");
  });

  it("renders the same markup twice and asks the source for nothing", () => {
    // No effect runs on the server, so the bar never observes the provider:
    // the source is not executed, and two renders of one provider agree.
    const { provider, source } = createMachineProvider();
    const html = renderToString(<DataViewsPagination provider={provider} />);
    expect(renderToString(<DataViewsPagination provider={provider} />)).toBe(
      html,
    );
    expect(source.calls).toHaveLength(0);
    expect(provider.store.result.state.get().pendingRequestId).toBe(null);
  });

  it("renders the baseline's links and forms from the query the location carries", () => {
    const navigation = createRecordingNavigation({
      href: "/machines?tab=overview&page=2&size=2",
    }).navigation;
    const { provider, source } = createMachineProvider({ navigation });
    const host = readProviderHost(provider);
    host.complete(host.refresh(), {
      status: "succeeded",
      page: createPage({
        rows: [buildMachine("m3", "three"), buildMachine("m4", "four")],
        matched: 6,
      }),
    });
    const html = renderToString(<DataViewsPagination provider={provider} />);
    // Every reachable page is a link the encoder spelled, host parameter kept.
    expect(html).toContain(
      'href="/machines?tab=overview&amp;page=1&amp;size=2"',
    );
    expect(html).toContain(
      'href="/machines?tab=overview&amp;page=3&amp;size=2"',
    );
    // The two GET forms, their selects named as the wire spells them.
    expect(html.match(/<form [^>]*method="get"/g)).toHaveLength(2);
    expect(html).toContain('name="size"');
    expect(html).toContain('name="page"');
    expect(html).toContain('type="hidden" name="tab" value="overview"');
    expect(source.calls).toHaveLength(0);
  });

  it("carries the open view in every link and form it spells", () => {
    const navigation = createRecordingNavigation({
      href: "/machines?view=x&page=2&size=2",
    }).navigation;
    const { provider } = createMachineProvider({
      navigation,
      views: createStandInViewStore(),
    });
    const host = readProviderHost(provider);
    host.complete(host.refresh(), {
      status: "succeeded",
      page: createPage({
        rows: [buildMachine("m3", "three"), buildMachine("m4", "four")],
        matched: 6,
      }),
    });
    const html = renderToString(<DataViewsPagination provider={provider} />);
    expect(html).toContain('href="/machines?view=x&amp;page=1&amp;size=2"');
    expect(html).toContain('type="hidden" name="view" value="x"');
  });

  it("renders results the provider already holds", () => {
    const { provider, source } = createMachineProvider({
      initialState: { query: "page=1&size=2" },
    });
    // Fed through the host by hand: nothing observes the provider here.
    const host = readProviderHost(provider);
    host.complete(host.refresh(), {
      status: "succeeded",
      page: createPage({
        rows: [buildMachine("m1", "one"), buildMachine("m2", "two")],
        matched: 5,
      }),
    });
    const html = renderToString(<DataViewsPagination provider={provider} />);
    expect(html).toContain("Showing 1–2 out of 5 items");
    expect(html).toContain("of 3 pages");
    expect(source.calls).toHaveLength(0);
  });

  it("carries the words it is given in the server's markup", () => {
    const { provider } = createMachineProvider();
    const html = renderToString(
      <DataViewsPagination
        provider={provider}
        messages={{ rowsPerPage: () => "Lignes par page", pagination: "Pages" }}
      />,
    );
    expect(html).toContain('aria-label="Pages"');
    expect(html).toContain("Lignes par page");
    expect(html).not.toContain("Items per page");
  });
});
