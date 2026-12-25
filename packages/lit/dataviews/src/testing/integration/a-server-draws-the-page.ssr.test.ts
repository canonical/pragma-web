/*
 * Past the size a file usually keeps: what a server sends is one page, and each
 * part of it is held here to the same three things, what it links to, what it
 * submits and what waits for scripts, read out of the markup by the same
 * readers. A part held in another file would no longer be held beside the
 * others.
 */
import {
  createAddressedNavigation,
  createStandInViewStore,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html, LitElement } from "lit";
import { describe, expect, it, vi } from "vitest";
import { createStoryProvider } from "../../../testing/index.js";
import { createColumns } from "../../index.js";
import { connectDataViews } from "../../lib/server/index.js";
import { virtualizeRows } from "../../lib/virtualization/index.js";
import "../../lib/elements/DataTableSettingsMenu/index.js";
import "../../lib/elements/DataViews/index.js";
import "../../lib/elements/DataViewsActionBar/index.js";
import "../../lib/elements/DataViewsFilters/index.js";
import "../../lib/elements/DataViewsPagination/index.js";
import "../../lib/elements/DataViewsQueryBar/index.js";
import "../../lib/elements/DataViewsSavedViews/index.js";
import "../../lib/elements/DataViewsSearch/index.js";
import "../../lib/elements/DataViewsSortPanel/index.js";
import "../../lib/elements/DataViewsTable/index.js";

connectDataViews();

const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", header: "Host", sortable: true, rowHeader: true },
    { field: "status", header: "Status", sortable: true },
    { field: "owner", header: "Owner" },
  ],
});

/** The page a server sends: one root, its table and its pagination. */
const draw = (navigation = createAddressedNavigation()): string =>
  collectResultSync(
    render(
      html`<ds-data-views
        .provider=${createStoryProvider({
          query: "page=2&size=5",
          navigation,
        })}
        ><ds-data-views-table
          id="machines"
          label="Machines"
          selectable
          .columns=${columns}
        ></ds-data-views-table
        ><ds-data-views-pagination
          .sizes=${[5, 10]}
        ></ds-data-views-pagination
      ></ds-data-views>`,
    ),
  );

/** The declarative shadow root of one element, as the server wrote it. */
const readWholeRoot = (markup: string, tag: string): string => {
  const [, root = ""] =
    new RegExp(
      `<${tag}[^>]*><template shadowroot="open" shadowrootmode="open">([\\s\\S]*?)</template>`,
    ).exec(markup) ?? [];
  return root;
};

/** What that root draws: its markup, less its stylesheets. */
const readRoot = (markup: string, tag: string): string =>
  readWholeRoot(markup, tag).replace(/<style>[\s\S]*?<\/style>/, "");

describe("a server draws the page", () => {
  it("writes each element's shadow root declaratively, with its stylesheets in it", () => {
    const markup = draw();

    for (const tag of [
      "ds-data-views",
      "ds-data-views-table",
      "ds-data-views-pagination",
    ]) {
      expect(readWholeRoot(markup, tag)).toContain("<style>");
    }
    expect(readWholeRoot(markup, "ds-data-views-table")).toContain(
      ".ds.data-table",
    );
    expect(readWholeRoot(markup, "ds-data-views-table")).toMatch(
      /:host\s*\{\s*display:\s*flex/,
    );
  });

  it("draws the rows of the page the address names", () => {
    const table = readRoot(draw(), "ds-data-views-table");

    expect(table.match(/class="ds data-table-row"/g)).toHaveLength(5);
    expect(table).toContain("fir.example.com");
    expect(table).not.toContain("alder.example.com");
  });

  it("makes each sortable heading a link to its ordering, from the first page", () => {
    const table = readRoot(draw(), "ds-data-views-table");

    expect(table).toMatch(
      /<a\s+href="\/machines\?sort=name__asc&amp;page=1&amp;size=5"\s+id="heading-name"\s+class="sort"/,
    );
    expect(table).not.toContain("<button");
  });

  it("draws checkboxes that wait for scripts, and no menu or handle that needs them", () => {
    const table = readRoot(draw(), "ds-data-views-table");

    expect(table.match(/type="checkbox"/g)).toHaveLength(6);
    expect(table.match(/disabled/g)?.length).toBeGreaterThanOrEqual(6);
    expect(table).not.toContain("popover");
    expect(table).not.toContain('role="separator"');
    expect(table).not.toContain("aria-selected");
  });

  it("makes each reachable page a link, and each select a GET form with what else the address holds", () => {
    const bar = readRoot(draw(), "ds-data-views-pagination");

    expect(bar).toContain('href="/machines?page=3&amp;size=5"');
    expect(bar).toContain('href="/machines?page=1&amp;size=5"');
    expect(bar.match(/<form\s+method="get"/g)).toHaveLength(2);
    expect(bar).toMatch(/<select[^>]*name="size"/);
    expect(bar).toMatch(/<select[^>]*name="page"/);
    // The page's form carries the size, and the size's form no page.
    expect(bar).toMatch(/<input type="hidden" name="size" value="5"/);
    expect(bar.match(/type="submit"/g)).toHaveLength(2);
    expect(bar).not.toContain("data-hydrated");
  });

  it("makes the search a GET form named as the address spells it, with the rest of the query", () => {
    const search = (
      navigation?: ReturnType<typeof createAddressedNavigation>,
    ) =>
      readRoot(
        collectResultSync(
          render(
            html`<ds-data-views
              .provider=${createStoryProvider({
                query: "q=birch&page=2&size=5",
                navigation,
              })}
              ><ds-data-views-search
                description="Hosts and owners"
              ></ds-data-views-search
            ></ds-data-views>`,
          ),
        ),
        "ds-data-views-search",
      );

    const linked = search(createAddressedNavigation());
    expect(linked).toMatch(
      /<form\s+method="get"\s+class="ds data-views-search"/,
    );
    expect(linked).toMatch(/<input[^>]*type="search"[^>]*name="q"/);
    expect(linked).toMatch(/<input[^>]*type="search"[^>]*value="birch"/);
    expect(linked).toContain('<input type="hidden" name="page" value="1"');
    expect(linked).toContain('<input type="hidden" name="size" value="5"');
    expect(linked).toContain('type="submit"');
    expect(linked).toMatch(/aria-describedby="description"/);

    const waiting = search();
    expect(waiting).toContain('class="ds data-views-search scripted"');
    expect(waiting).not.toContain("method=");
    expect(waiting).not.toContain("name=");
    expect(waiting).not.toContain("submit");
  });

  it("makes the filters a GET form of named controls, with links to clear and nothing that needs scripts", () => {
    const filters = (
      navigation?: ReturnType<typeof createAddressedNavigation>,
    ) =>
      readRoot(
        collectResultSync(
          render(
            html`<ds-data-views
              .provider=${createStoryProvider({
                query: "status=failed&cores__gte=4&cores__gte__1=2&q=birch",
                navigation,
              })}
              ><ds-data-views-filters></ds-data-views-filters
            ></ds-data-views>`,
          ),
        ),
        "ds-data-views-filters",
      );

    const linked = filters(createAddressedNavigation());
    expect(linked).toMatch(
      /<form[^>]*method="get"[^>]*class="ds data-views-filters"/,
    );
    expect(linked).toMatch(
      /<input[^>]*type="checkbox"[^>]*name="status"[^>]*value="failed"[^>]*checked/,
    );
    expect(linked).toMatch(
      /<input[^>]*type="number"[^>]*name="cores__gte"[^>]*value="2"/,
    );
    expect(linked).toContain(
      '<input type="hidden" name="cores__gte__1" value="4"',
    );
    expect(linked).toContain('<input type="hidden" name="q" value="birch"');
    expect(linked).toMatch(/<a class="clear" href="[^"]+"/);
    expect(linked).toContain('type="submit"');
    // How a text matches and each input's own Clear wait for scripts.
    expect(linked).not.toContain("<select");

    const waiting = filters();
    expect(waiting).toContain('class="ds data-views-filters scripted"');
    expect(waiting).not.toContain("method=");
    expect(waiting).not.toMatch(/ name="/);
    expect(waiting).not.toContain("<a ");
    expect(waiting).not.toContain('type="submit"');
  });

  it("draws the query bar for a page without scripts: forms, links and a disclosure in one shadow root", () => {
    const bar = (navigation?: ReturnType<typeof createAddressedNavigation>) =>
      readRoot(
        collectResultSync(
          render(
            html`<ds-data-views
              .provider=${createStoryProvider({
                query: "status=failed&q=birch",
                navigation,
              })}
              ><ds-data-views-query-bar
                .quickFilters=${["status", "cores"]}
              ></ds-data-views-query-bar
            ></ds-data-views>`,
          ),
        ),
        "ds-data-views-query-bar",
      );

    const linked = bar(createAddressedNavigation());
    expect(linked).not.toContain("data-hydrated");
    // The field: a plain search input in a GET form with the rest of the query.
    expect(linked).toMatch(
      /<search class="search"\s*>(<!--[^>]*-->)*<form[^>]*method="get"/,
    );
    expect(linked).toMatch(
      /<input[^>]*type="search"[^>]*name="q"[^>]*value="birch"/,
    );
    expect(linked).toContain(
      '<input type="hidden" name="status" value="failed"',
    );
    // A chip's remove, Clear and a quick filter's words are links.
    expect(linked).toMatch(/<a[^>]*class="remove"[^>]*href="\/machines\?/);
    expect(linked).toMatch(/<a[^>]*class="ds button tertiary clear"[^>]*href=/);
    expect(linked).toMatch(/<a[^>]*class="word"[^>]*href=/);
    // A quick filter's panel is a GET form with its submit.
    expect(linked).toMatch(/<form[^>]*class="ds data-views-quick-filter-form"/);
    expect(linked).toContain("popovertarget=");
    // The filters sit in a disclosure, and the sheet's dialog is drawn whole.
    expect(linked).toMatch(
      /<details[^>]*class="ds data-views-query-bar-filters-disclosure filters"/,
    );
    expect(
      linked.match(/class="ds data-views-filters( filters)?"/g),
    ).toHaveLength(2);
    expect(linked).toContain('command="show-modal"');
    // Nothing that needs scripts: no combobox, no suggestions, no entry in a chip.
    expect(linked).not.toContain('role="combobox"');
    expect(linked).not.toContain("query-input-suggestions");

    const waiting = bar();
    expect(waiting).not.toContain("<a ");
    expect(waiting).not.toContain("<form");
    expect(waiting).not.toMatch(/ name="/);
    expect(waiting).not.toContain("<details");
    expect(waiting).toMatch(/<input[^>]*type="search"[^>]*disabled/);
  });

  it("makes each change of the sort panel a link to its ordering, and none where it leads nowhere", () => {
    const panel = (navigation?: ReturnType<typeof createAddressedNavigation>) =>
      readRoot(
        collectResultSync(
          render(
            html`<ds-data-views
              .provider=${createStoryProvider({
                query: "sort=name__asc&page=2&size=5",
                navigation,
              })}
              ><ds-data-views-sort-panel></ds-data-views-sort-panel
            ></ds-data-views>`,
          ),
        ),
        "ds-data-views-sort-panel",
      );

    const linked = panel(createAddressedNavigation());
    expect(linked).toContain("Host, ascending");
    // One term: it moves nowhere, and leaves by a link from the first page.
    expect(linked.match(/<a\s/g)).toHaveLength(1);
    expect(linked).toMatch(
      /<a\s+href="\/machines\?page=1&amp;size=5"\s+class="remove"\s+data-control="name:remove"/,
    );
    expect(linked).not.toContain("<button");

    const waiting = panel();
    expect(waiting).toContain("Host, ascending");
    expect(waiting).not.toContain("<a ");
    expect(waiting).not.toContain("<button");
  });

  it("draws the action bar over a selection the provider already holds, with its slots and no tooltip", () => {
    const bar = (prepare?: Parameters<typeof createStoryProvider>[0]) =>
      readRoot(
        collectResultSync(
          render(
            html`<ds-data-views .provider=${createStoryProvider(prepare)}
              ><ds-data-views-action-bar
                ><button slot="actions">Archive</button></ds-data-views-action-bar
              ></ds-data-views
            >`,
          ),
        ),
        "ds-data-views-action-bar",
      );

    expect(bar()).not.toContain("<fieldset");

    const selected = bar({
      prepare: ({ store }) => store.selection.add(["m-01", "m-02"]),
    });
    expect(selected).toMatch(
      /<fieldset\s+class="ds data-table-action-bar contrasted"\s+aria-label="Selection actions"/,
    );
    expect(selected).toContain("2 machines selected");
    expect(selected).toContain('<slot name="actions">');
    expect(selected).toMatch(/aria-label="Deselect 2 machines"/);
    expect(selected).not.toContain('role="tooltip"');
  });

  it("says of the saved views only that they need scripts, to a page that runs none", () => {
    const views = readRoot(
      collectResultSync(
        render(
          html`<ds-data-views
            .provider=${createStoryProvider({ views: createStandInViewStore() })}
            ><ds-data-views-saved-views></ds-data-views-saved-views
          ></ds-data-views>`,
        ),
      ),
      "ds-data-views-saved-views",
    );

    expect(views).toMatch(
      /<fieldset\s+class="ds data-views-saved-views"\s+aria-label="Saved views"/,
    );
    expect(views).toContain(
      '<noscript><p class="unavailable">Saved views need JavaScript. A link to a query still works.</p></noscript>',
    );
    expect(views).not.toContain("<select");
    expect(views).not.toContain("<button");
    expect(views).not.toContain("<dialog");
  });

  it("throws for saved views over a provider that was given none", () => {
    expect(() =>
      collectResultSync(
        render(
          html`<ds-data-views .provider=${createStoryProvider()}
            ><ds-data-views-saved-views></ds-data-views-saved-views
          ></ds-data-views>`,
        ),
      ),
    ).toThrow(/views/);
  });

  it("draws every row of a virtualized table, each with its place, for a reader without scripts", () => {
    const table = readRoot(
      collectResultSync(
        render(
          html`<ds-data-views-table
            label="Machines"
            .provider=${createStoryProvider({ query: "page=1&size=5" })}
            .columns=${columns}
            .virtualization=${virtualizeRows({ estimatedRowHeight: 24 })}
          ></ds-data-views-table>`,
        ),
      ),
      "ds-data-views-table",
    );

    expect(table).toMatch(/<table[^>]*class="table dense bounded"/);
    expect(table).toMatch(/<table[^>]*aria-rowcount="6"/);
    expect(table.match(/class="ds data-table-row"/g)).toHaveLength(5);
    expect(table.match(/aria-rowindex="\d"/g)).toEqual(
      [1, 2, 3, 4, 5, 6].map((place) => `aria-rowindex="${place}"`),
    );
    expect(table).toMatch(/<tbody[^>]*aria-busy="false"/);
    expect(table).not.toContain("padding-block");
  });

  it("leaves out links, names and methods where nothing leads anywhere", () => {
    const markup = collectResultSync(
      render(
        html`<ds-data-views-table
            label="Machines"
            .provider=${createStoryProvider({ query: "page=2&size=5" })}
            .columns=${columns}
          ></ds-data-views-table
          ><ds-data-views-pagination
            .provider=${createStoryProvider({ query: "page=2&size=5" })}
          ></ds-data-views-pagination>`,
      ),
    );

    expect(markup).not.toContain("<a ");
    expect(markup).not.toContain('method="get"');
    expect(markup).not.toMatch(/<select[^>]*name=/);
  });

  it("runs no element's connectedCallback, and observes nothing", () => {
    const connected = vi.spyOn(LitElement.prototype, "connectedCallback");
    const provider = createStoryProvider();
    const observed = vi.spyOn(provider, "observe");

    collectResultSync(
      render(
        html`<ds-data-views .provider=${provider}
          ><ds-data-views-table
            label="Machines"
            .columns=${columns}
          ></ds-data-views-table
        ></ds-data-views>`,
      ),
    );

    expect(connected).not.toHaveBeenCalled();
    expect(observed).not.toHaveBeenCalled();
  });

  it("throws for a part with neither a provider nor a root: none comes later", () => {
    expect(() =>
      collectResultSync(
        render(html`<ds-data-views-pagination></ds-data-views-pagination>`),
      ),
    ).toThrow(
      "<ds-data-views-pagination> has no provider: it is in no <ds-data-views> and was given none.",
    );
  });

  it("throws for a table that cannot be drawn, as a browser's does", () => {
    const provider = createStoryProvider();
    const drawTable = (label: string, id: string) =>
      collectResultSync(
        render(
          html`<ds-data-views-table
            id=${id}
            label=${label}
            settings
            .provider=${provider}
            .columns=${columns}
          ></ds-data-views-table>`,
        ),
      );

    expect(() => drawTable("", "machines")).toThrow("requires a label");
    expect(() => drawTable("Machines", "")).toThrow(
      "takes an id with settings",
    );
    expect(drawTable("Machines", "machines")).toContain(
      "<ds-data-table-settings-menu",
    );
  });

  it("draws the settings menu inside the table: links to each arrangement, or a button that waits", () => {
    const menu = (navigation?: ReturnType<typeof createAddressedNavigation>) =>
      readRoot(
        collectResultSync(
          render(
            html`<ds-data-views-table
              id="machines"
              label="Machines"
              settings
              .provider=${createStoryProvider({
                query: "page=2&size=5",
                navigation,
              })}
              .columns=${columns}
            ></ds-data-views-table>`,
          ),
        ),
        "ds-data-table-settings-menu",
      );

    const linked = menu(createAddressedNavigation());
    expect(linked).toMatch(/<button[^>]*aria-label="Table settings"/);
    expect(linked).not.toMatch(/<button[^>]*disabled/);
    expect(linked).not.toContain("aria-haspopup");
    expect(linked).toMatch(
      /<a class="ds dropdown-button-menu-item" href="\/machines\?[^"]*table\.machines\.hidden=status[^"]*"/,
    );
    // What would change nothing leads nowhere, and waits for scripts.
    expect(linked).toMatch(
      /<div\s+class="ds dropdown-button-menu-item disabled"[^>]*data-requires-script/,
    );

    const waiting = menu();
    expect(waiting).toMatch(/<button[^>]*disabled/);
    expect(waiting).not.toContain("<a ");
  });

  it("throws for a settings menu no table draws: none comes later", () => {
    expect(() =>
      collectResultSync(
        render(
          html`<ds-data-views .provider=${createStoryProvider()}
            ><ds-data-table-settings-menu></ds-data-table-settings-menu
          ></ds-data-views>`,
        ),
      ),
    ).toThrow(
      "<ds-data-table-settings-menu> is drawn by a <ds-data-views-table> with settings: it is in none.",
    );
  });
});
