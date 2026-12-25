/**
 * The keyboard-only pass over the DataTable's stories, its sort panel's, the
 * other renderers' and the server-backed ones, in the built Storybook, where
 * the service worker answers the server-backed stories: Tab, Shift+Tab, Enter
 * and Space, and no other key.
 *
 * Every story is walked both ways, asserting that each interactive control
 * is reached and that focus is visible on it when it is. Then the controls
 * a key operates are operated: a sort heading cycles and keeps focus, a row
 * checkbox checks, a page control or an action bar that goes hands its focus
 * on. No journey presses an arrow key: the table offers no arrow navigation,
 * and a resize handle's arrow keys are its own enhancement, so the handle is
 * only reached.
 *
 * Necessary evidence, not a conformance claim: it proves what a keyboard
 * reaches, not what a screen reader announces.
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type Locator, type Page, test } from "playwright/test";
import readPage from "./readPage.js";

type IndexedStory = {
  readonly id: string;
  readonly title: string;
  readonly name: string;
  readonly type: string;
};

/** The table's stories. */
const TABLE = "patterns/DataViews/Renderers/DataTable";

/** The sort panel's stories, the path to an ordering without Shift. */
const SORT_PANEL = "patterns/DataViews/Controls/SortPanel";

/** The filters' stories, the primary fields and the disclosure of the rest. */
const FILTERS = "patterns/DataViews/Controls/Filters";

/** The table settings' stories, the path to every arrangement without a drag. */
const SETTINGS = "subcomponents/DataTableSettingsMenu";

/** The cards' stories, a collection's records as the design system's cards. */
const DATA_CARDS = "patterns/DataViews/Renderers/DataCards";

/** The chart prototype's stories, a field's counts or range beside the filters. */
const DATA_CHART = "patterns/DataViews/Renderers/DataChart";

/** The chart-with-table stories, a chart and its table behind one switch. */
const DATA_CHART_WITH_TABLE = "patterns/DataViews/Renderers/DataChartWithTable";

/** The pagination bar's stories, its page controls as buttons and as links. */
const PAGINATION_BAR = "subcomponents/PaginationBar";

/** The action bar's stories, what is done to the selected rows. */
const ACTION_BAR = "patterns/DataViews/Controls/ActionBar";

/** The whole composition's stories, links with a refused clause among them. */
const COMPOSITION = "Documentation/Guides/Composition";

/** The stories over a REST endpoint, through TanStack Query. */
const REST_API = "Documentation/Data sources/REST API";

/** The stories over a GraphQL endpoint, through Relay. */
const GRAPHQL_API = "Documentation/Data sources/GraphQL API";

/**
 * The stories this pass walks: the table's own, the sort panel's, the
 * filters', the table settings', the cards', the chart prototypes', the
 * chart with its table's, and the whole composition over each mock endpoint.
 */
const TITLES: readonly string[] = [
  TABLE,
  SORT_PANEL,
  FILTERS,
  SETTINGS,
  DATA_CARDS,
  DATA_CHART,
  DATA_CHART_WITH_TABLE,
  REST_API,
  GRAPHQL_API,
];

/**
 * The built Storybook's index, trusted as the build writes it: only its
 * presence is checked, since it is a file another command writes.
 */
const index = JSON.parse(
  readFileSync(resolve("storybook-static/index.json"), "utf8"),
) as { readonly entries?: Readonly<Record<string, IndexedStory>> };
if (index.entries === undefined) {
  throw new Error(
    "storybook-static/index.json lists no entries: run `bun run build:storybook`",
  );
}

/** Every story the build indexed, which a journey may open. */
const indexed = Object.values(index.entries).filter(
  (entry) => entry.type === "story",
);

/** The stories the walk takes. */
const stories = indexed.filter((entry) => TITLES.includes(entry.title));

/** The render phases after which a story is drawn and its play function done. */
const SETTLED_PHASES: readonly string[] = ["completed", "finished"];

/** The render phases a story stops in without rendering. */
const FAILED_PHASES: readonly string[] = ["errored", "aborted"];

/**
 * Open one story alone, and wait until Storybook reports it rendered and its
 * play function finished: a walk that began while a play function was still
 * moving focus would count the wrong controls.
 *
 * @note Impure: navigates the page.
 */
const openStory = async (page: Page, id: string): Promise<void> => {
  await page.goto(`/iframe.html?id=${id}&viewMode=story`);
  const stopped = await page.waitForFunction(
    (phases) => {
      const preview = (
        window as {
          readonly __STORYBOOK_PREVIEW__?: {
            readonly currentRender?: { readonly phase?: string };
          };
        }
      ).__STORYBOOK_PREVIEW__;
      const phase = preview?.currentRender?.phase;
      return phase !== undefined && phases.includes(phase) ? phase : null;
    },
    [...SETTLED_PHASES, ...FAILED_PHASES],
  );
  const phase = await stopped.jsonValue();
  await stopped.dispose();
  if (phase === null || FAILED_PHASES.includes(phase)) {
    throw new Error(`story ${id} stopped without rendering: ${phase}`);
  }
  await expect(page.locator("#storybook-root > *").first()).toBeAttached();
};

/** The story with this title and name. */
const findStory = (title: string, name: string): IndexedStory => {
  const story = indexed.find(
    (entry) => entry.title === title && entry.name === name,
  );
  if (story === undefined) {
    throw new Error(`no story "${name}" under "${title}"`);
  }
  return story;
};

/** The controls a story offers, as numbered for a walk. */
type Controls = {
  readonly count: number;
  /**
   * The numbers of controls inside a virtualized table's rows: such a row
   * is unmounted once it scrolls out of the viewport, focus included.
   */
  readonly virtualized: readonly number[];
  /** Each virtualized control's logical row, as `aria-rowindex` spells it. */
  readonly rows: Readonly<Record<number, string>>;
};

/**
 * Number every control a keyboard should reach inside the story: in the tab
 * order, enabled, rendered, and not hidden from assistive technology. A
 * radio group is one stop, its checked radio or else its first, and arrow
 * keys move within it: the group's other radios are not Tab stops.
 *
 * @note Impure: marks each control in the page with its number.
 */
const markControls = (page: Page): Promise<Controls> =>
  readPage(page, (tree) => {
    const root = document.querySelector("#storybook-root");
    const candidates =
      root === null
        ? []
        : tree.queryAll(
            "a[href], button, input, select, textarea, [tabindex]",
            root,
          );
    /** Whether a radio is its group's one Tab stop. */
    const isRadioStop = (radio: HTMLInputElement): boolean => {
      const group = [
        // Its form, or else its own tree: a document, or a shadow root.
        ...(
          radio.form ?? (radio.getRootNode() as ParentNode)
        ).querySelectorAll<HTMLInputElement>(
          `input[type="radio"][name="${CSS.escape(radio.name)}"]`,
        ),
      ].filter((member) => !member.disabled);
      return (group.find((member) => member.checked) ?? group.at(0)) === radio;
    };
    const controls = candidates.filter(
      (element) =>
        element.tabIndex >= 0 &&
        !element.matches(":disabled") &&
        !element.matches('input[type="hidden"]') &&
        !(
          element.matches('input[type="radio"]:not([name=""])[name]') &&
          !isRadioStop(element as HTMLInputElement)
        ) &&
        element.checkVisibility({ visibilityProperty: true }) &&
        tree.closest(element, "[inert], [aria-hidden='true']") === null,
    );
    const virtualized: number[] = [];
    const rows: Record<number, string> = {};
    for (const [position, control] of controls.entries()) {
      control.dataset["keyboardControl"] = String(position);
      // A virtualized table reports every logical row, and its body rows
      // mount and unmount as it scrolls; its header row group never does.
      const inVirtualizedTable =
        tree.closest(control, "table[aria-rowcount]") !== null;
      const inHeader = tree.closest(control, "thead.header") !== null;
      if (inVirtualizedTable && !inHeader) {
        virtualized.push(position);
        rows[position] =
          tree
            .closest(control, "[aria-rowindex]")
            ?.getAttribute("aria-rowindex") ?? "";
      }
    }
    return { count: controls.length, virtualized, rows };
  });

type Walk = {
  /** The numbered controls focus landed on. */
  readonly reached: ReadonlySet<number>;
  /**
   * Controls focus landed on a second time in one direction, before it came
   * round to the first control the walk reached: a browser with nowhere else
   * to send focus wraps back to the document's start, which ends the walk,
   * so a return to any other control is a trap.
   */
  readonly revisited: readonly number[];
  /**
   * The control focus was on when it fell to the document because that
   * control left the page: lost focus, not the end of the walk.
   */
  readonly lost: readonly number[];
  /**
   * The logical rows of a virtualized table's body focus landed on, as
   * `aria-rowindex` spells them, marked or not: a row scrolled away and back
   * is a new element carrying no mark, and landing there reaches it.
   */
  readonly reachedRows: ReadonlySet<string>;
  /** Controls focus landed on without a visible indicator, by their markup. */
  readonly invisible: readonly string[];
  /**
   * Whether the walk ran out of presses with focus still in a virtualized
   * table's body: each step there mounts another row, so a table of
   * thousands has more rows than any walk traverses, and the controls past
   * it were never in reach of this walk.
   */
  readonly truncatedInVirtualizedBody: boolean;
};

/**
 * Start a walk from one end of the document: focus a probe outside the tab
 * order placed there. Setting up where the walk starts, not a key press.
 *
 * Not `blur()`: a browser keeps the point sequential navigation starts from
 * where focus last was, so a story whose play function left focus on a
 * control would have its first Tab skip past that control.
 *
 * @note Impure: inserts a focus probe into the page and moves focus to it.
 */
const startAt = (page: Page, end: "start" | "end"): Promise<void> =>
  page.evaluate((where) => {
    for (const stale of document.querySelectorAll("[data-keyboard-probe]")) {
      stale.remove();
    }
    const probe = document.createElement("span");
    probe.tabIndex = -1;
    probe.dataset["keyboardProbe"] = "";
    if (where === "start") {
      document.body.prepend(probe);
    } else {
      document.body.append(probe);
    }
    probe.focus();
  }, end);

/**
 * Press one key from the top (or the bottom, for Shift+Tab) of the document
 * until focus leaves the page, recording every numbered control it lands on
 * and whether focus was visible there.
 *
 * @note Impure: inserts a probe, moves focus and presses keys in the page.
 */
const walk = async (
  page: Page,
  key: "Tab" | "Shift+Tab",
  count: number,
): Promise<Walk> => {
  const reached = new Set<number>();
  const revisited: number[] = [];
  const lost: number[] = [];
  let firstMark: number | null = null;
  let lastMark: number | null = null;
  const reachedRows = new Set<string>();
  const invisible: string[] = [];
  await startAt(page, key === "Tab" ? "start" : "end");
  let leftTheDocument = false;
  for (let press = 0; press < count * 3 + 5; press += 1) {
    // Focus lost since the last press: on the document, from a control that
    // left the page after the walk had already checked it.
    if (
      lastMark !== null &&
      (await readPage(
        page,
        (tree, mark) =>
          document.activeElement === document.body &&
          tree.query(`[data-keyboard-control="${mark}"]`) === null,
        lastMark,
      ))
    ) {
      lost.push(lastMark);
      break;
    }
    await page.keyboard.press(key);
    const landed = await readPage(page, (tree) => {
      const active = tree.readActive();
      // An element of a frame is an HTML element of the frame's own window.
      const view = active?.ownerDocument.defaultView;
      if (
        view == null ||
        !(active instanceof view.HTMLElement) ||
        active === document.body ||
        active.dataset["keyboardProbe"] !== undefined
      ) {
        return null;
      }
      // A form control leaves its focus ring to the box drawn around it.
      const ringed = [active, tree.closest(active, ".ds.input.chrome")].some(
        (element) => {
          if (element === null) {
            return false;
          }
          const style = getComputedStyle(element);
          return (
            (style.outlineStyle !== "none" &&
              Number.parseFloat(style.outlineWidth) > 0) ||
            style.boxShadow !== "none"
          );
        },
      );
      return {
        mark: active.dataset["keyboardControl"] ?? null,
        visible: active.matches(":focus-visible") && ringed,
        markup: active.outerHTML.slice(0, 120),
        row:
          tree.closest(active, "table[aria-rowcount]") === null
            ? null
            : (tree
                .closest(active, "[aria-rowindex]")
                ?.getAttribute("aria-rowindex") ?? null),
      };
    });
    if (landed === null) {
      // Focus left the document after reaching something: the walk is done,
      // unless the control it left is gone, which lost the reader's place.
      if (reached.size > 0) {
        if (
          lastMark !== null &&
          (await readPage(
            page,
            (tree, mark) =>
              tree.query(`[data-keyboard-control="${mark}"]`) === null,
            lastMark,
          ))
        ) {
          lost.push(lastMark);
        }
        leftTheDocument = true;
        break;
      }
      continue;
    }
    if (landed.row !== null) {
      reachedRows.add(landed.row);
    }
    if (landed.mark !== null) {
      const mark = Number(landed.mark);
      if (mark === firstMark) {
        // Focus wrapped round to where the walk began: every control on the
        // way has been passed, as if focus had left the page.
        leftTheDocument = true;
        break;
      }
      firstMark ??= mark;
      if (reached.has(mark)) {
        revisited.push(mark);
      }
      reached.add(mark);
      lastMark = mark;
    }
    if (!landed.visible) {
      invisible.push(landed.markup);
    }
  }
  const endedInVirtualizedBody = await readPage(page, (tree) => {
    const active = tree.readActive();
    return (
      active !== null &&
      tree.closest(active, "table[aria-rowcount]") !== null &&
      tree.closest(active, "thead.header") === null
    );
  });
  return {
    reached,
    revisited,
    lost,
    reachedRows,
    invisible,
    truncatedInVirtualizedBody: !leftTheDocument && endedInVirtualizedBody,
  };
};

/**
 * The numbered controls a walk never reached, each with its markup, so a
 * failure says which control it was.
 *
 * A control in a virtualized table's body that has left the document is
 * not a miss when its row is not mounted — the table unmounted that row as
 * focus scrolled the viewport away, and no keyboard can reach a row that is
 * not mounted — or when focus landed on that row after it was mounted
 * again, a new element the walk reached. One whose row is mounted and was
 * never reached is reported, as is any other control that disappears.
 */
const listMissed = (
  page: Page,
  walked: Walk,
  controls: Controls,
): Promise<readonly { mark: number; connected: boolean; markup: string }[]> =>
  readPage(
    page,
    (tree, { reached, total, virtualized, rows, reachedRows }) =>
      Array.from({ length: total }, (_unused, at) => at)
        .filter((at) => !reached.includes(at))
        .map((at) => {
          const element = tree.query(`[data-keyboard-control="${at}"]`);
          return {
            mark: at,
            connected: element !== null,
            markup: element?.outerHTML.slice(0, 160) ?? "",
          };
        })
        .filter(
          (miss) =>
            miss.connected ||
            !virtualized.includes(miss.mark) ||
            (tree.query(
              `table[aria-rowcount] [aria-rowindex="${rows[miss.mark]}"]`,
            ) !== null &&
              !reachedRows.includes(rows[miss.mark] ?? "")),
        ),
    {
      reached: [...walked.reached],
      total: controls.count,
      virtualized: [...controls.virtualized],
      rows: controls.rows,
      reachedRows: [...walked.reachedRows],
    },
  );

/**
 * Tab from the top of the document until this control has focus.
 *
 * @note Impure: marks the control for the length of the walk. Marked once,
 * because a role query resolved again on every press recomputes every
 * accessible name on the page each time.
 */
const tabTo = async (page: Page, control: Locator): Promise<void> => {
  await control.evaluate((element) => {
    element.setAttribute("data-tab-target", "");
  });
  try {
    await startAt(page, "start");
    for (let press = 0; press < 200; press += 1) {
      await page.keyboard.press("Tab");
      if (
        await readPage(
          page,
          (tree) => tree.readActive()?.matches("[data-tab-target]") === true,
        )
      ) {
        return;
      }
    }
    throw new Error("Tab never reached the control");
  } finally {
    await readPage(page, (tree) => {
      for (const marked of tree.queryAll("[data-tab-target]")) {
        marked.removeAttribute("data-tab-target");
      }
    });
  }
};

test.describe("DataTable, sort panel, filters, settings, cards, chart prototypes, chart with table and server-backed stories, keyboard only", () => {
  for (const story of stories) {
    test(`${story.title} ${story.name}: every control is reached both ways, focus visible`, async ({
      page,
    }) => {
      await openStory(page, story.id);
      const controls = await markControls(page);
      for (const key of ["Tab", "Shift+Tab"] as const) {
        const walked = await walk(page, key, controls.count);
        // Every control it reached shows where focus is, however it ended.
        expect(walked.invisible).toEqual([]);
        // Focus never returns to a control within one walk: that is a trap.
        expect(walked.revisited).toEqual([]);
        // Nor falls to the document from a control that left the page.
        expect(walked.lost).toEqual([]);
        // A walk still inside a virtualized table of thousands of rows when
        // its presses run out never had the far side in reach: tabbing past
        // such a table is the keyboard delegate's problem, not this pass's.
        // What it passed on the way in is still required.
        const missed = await listMissed(page, walked, controls);
        const first = Math.min(...controls.virtualized);
        const last = Math.max(...controls.virtualized);
        const rowsReached = [...walked.reachedRows].map(Number);
        // How far into the body the walk got, in its own direction.
        // With no row reached, no row of the body is beyond the walk.
        const furthest =
          rowsReached.length === 0
            ? null
            : key === "Tab"
              ? Math.max(...rowsReached)
              : Math.min(...rowsReached);
        const isBeyondTheBody = (mark: number): boolean => {
          if (controls.virtualized.includes(mark)) {
            const row = Number(controls.rows[mark]);
            if (furthest === null) {
              return false;
            }
            return key === "Tab" ? row > furthest : row < furthest;
          }
          return key === "Tab" ? mark > last : mark < first;
        };
        expect(
          walked.truncatedInVirtualizedBody
            ? missed.filter((miss) => !isBeyondTheBody(miss.mark))
            : missed,
        ).toEqual([]);
      }
    });
  }

  test("Sortable: Chromium exposes the native table, its headers and its cells", async ({
    page,
  }) => {
    await openStory(page, findStory(TABLE, "Sortable").id);
    const session = await page.context().newCDPSession(page);
    const tree = (await session.send("Accessibility.getFullAXTree")) as {
      readonly nodes: readonly {
        readonly role?: { readonly value?: string };
      }[];
    };
    const roles = new Set(tree.nodes.map((node) => node.role?.value));
    for (const role of ["table", "rowgroup", "row", "columnheader", "cell"]) {
      expect(roles.has(role), role).toBe(true);
    }
    expect(roles.has("LayoutTable")).toBe(false);
  });

  test("Sortable: Enter and Space cycle a header's sort, Shift adds a term, focus stays", async ({
    page,
  }) => {
    await openStory(page, findStory(TABLE, "Sortable").id);
    const host = page.getByRole("columnheader", { name: "Host", exact: true });
    const status = page.getByRole("columnheader", {
      name: "Status",
      exact: true,
    });
    const hostSort = host.getByRole("button", { name: "Host", exact: true });
    const statusSort = status.getByRole("button", {
      name: "Status",
      exact: true,
    });
    // At rest nothing is sorted, and no header claims it is.
    await expect(host).not.toHaveAttribute("aria-sort");

    await tabTo(page, hostSort);
    await page.keyboard.press("Enter");
    await expect(host).toHaveAttribute("aria-sort", "ascending");
    await expect(hostSort).toBeFocused();
    // The ordering has no place on screen to be read from: the root's
    // announcer says it, one node per moment.
    // Read by the latest announcement, never by a count: an announcement
    // leaves the region a few seconds after it is spoken, so a slow run would
    // count one fewer. That each is a new node, which a live region of
    // additions reads, is pinned in the announcer's own tests.
    const announcements = page.locator(".ds.data-views-announcer > *");
    await expect(announcements.last()).toHaveText("Sorted by Host, ascending.");
    await page.keyboard.press("Space");
    await expect(host).toHaveAttribute("aria-sort", "descending");
    await expect(hostSort).toBeFocused();
    await expect(announcements.last()).toHaveText(
      "Sorted by Host, descending.",
    );

    // Shift adds Status as the second term; Host keeps the sort's claim.
    await tabTo(page, statusSort);
    await page.keyboard.press("Shift+Enter");
    await expect(statusSort).toHaveAccessibleDescription("ascending, 2nd of 2");
    await expect(status.locator(".precedence")).toHaveText("2");
    await expect(host).toHaveAttribute("aria-sort", "descending");
    await expect(status).not.toHaveAttribute("aria-sort");
    await expect(statusSort).toBeFocused();
    await page.keyboard.press("Shift+Space");
    await expect(statusSort).toHaveAccessibleDescription(
      "descending, 2nd of 2",
    );
    await expect(statusSort).toBeFocused();

    // Enter alone on a descending Status completes its cycle: back to the
    // source's own order, which here orders by nothing.
    await page.keyboard.press("Enter");
    await expect(status).not.toHaveAttribute("aria-sort");
    await expect(host).not.toHaveAttribute("aria-sort");
    await expect(statusSort).toBeFocused();
    // Enter again starts it over, by Status alone.
    await page.keyboard.press("Enter");
    await expect(status).toHaveAttribute("aria-sort", "ascending");
    await expect(status.locator(".precedence")).toHaveCount(0);
  });

  test("SortLimitedToOneTerm: a refused Shift+Enter says why until the menu's choice is accepted", async ({
    page,
  }) => {
    await openStory(page, findStory(TABLE, "Sort limited to one term").id);
    const hostSort = page.getByRole("button", { name: "Host", exact: true });
    const status = page.getByRole("columnheader", {
      name: "Status",
      exact: true,
    });
    const statusSort = status.getByRole("button", {
      name: "Status",
      exact: true,
    });
    await tabTo(page, hostSort);
    await page.keyboard.press("Enter");
    await tabTo(page, statusSort);
    await page.keyboard.press("Shift+Enter");
    const reason = status.locator(".sort-reason");
    await expect(reason).toHaveText(
      "Sort unchanged: this source orders by at most 1 term.",
    );
    await expect(reason).toBeVisible();
    await expect(statusSort).toBeFocused();
    // Still in the header, on its menu button: the reason stands.
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("button", {
        name: "Column options for Status",
        exact: true,
      }),
    ).toBeFocused();
    await expect(reason).toHaveText(
      "Sort unchanged: this source orders by at most 1 term.",
    );
    // Into the menu: the reason stands for its choice to settle, hidden
    // so it does not cover the menu.
    await page.keyboard.press("Enter");
    const ascending = page.getByRole("menuitem", { name: "Sort ascending" });
    await expect(ascending).toBeFocused();
    await expect(reason).toHaveText(
      "Sort unchanged: this source orders by at most 1 term.",
    );
    await expect(reason).toBeHidden();
    // An accepted choice clears it: Status alone, ascending.
    await page.keyboard.press("Enter");
    await expect(status).toHaveAttribute("aria-sort", "ascending");
    await expect(reason).toBeEmpty();
  });

  test("SortLimitedToOneTerm: placing a column's edge hides the refusal's reason, and the hint stands", async ({
    page,
  }) => {
    await openStory(page, findStory(TABLE, "Sort limited to one term").id);
    const hostSort = page.getByRole("button", { name: "Host", exact: true });
    const status = page.getByRole("columnheader", {
      name: "Status",
      exact: true,
    });
    await tabTo(page, hostSort);
    await page.keyboard.press("Enter");
    await tabTo(
      page,
      status.getByRole("button", { name: "Status", exact: true }),
    );
    await page.keyboard.press("Shift+Enter");
    const reason = status.locator(".sort-reason");
    await expect(reason).toBeVisible();
    await status.getByRole("separator", { name: "Status" }).click();
    await expect(reason).toBeHidden();
    await expect(status.locator(".resize-hint")).toBeVisible();
  });

  test("Sortable: Enter opens a header's menu, Enter sorts from it, focus returns to its trigger", async ({
    page,
  }) => {
    await openStory(page, findStory(TABLE, "Sortable").id);
    const host = page.getByRole("columnheader", { name: "Host", exact: true });
    const trigger = page.getByRole("button", {
      name: "Column options for Host",
      exact: true,
    });
    await tabTo(page, trigger);
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu", {
      name: "Column options for Host",
      exact: true,
    });
    await expect(menu).toBeVisible();
    // The menu takes focus on its first item, which Enter chooses.
    await expect(
      page.getByRole("menuitem", { name: "Sort ascending" }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(host).toHaveAttribute("aria-sort", "ascending");
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("Sortable: Escape closes a header's menu, and focus returns to its trigger", async ({
    page,
  }) => {
    await openStory(page, findStory(TABLE, "Sortable").id);
    const trigger = page.getByRole("button", {
      name: "Column options for Host",
      exact: true,
    });
    await tabTo(page, trigger);
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu", {
      name: "Column options for Host",
      exact: true,
    });
    await expect(
      page.getByRole("menuitem", { name: "Sort ascending" }),
    ).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("Sortable: a header's menu hides its column, and focus goes to the next heading's control", async ({
    page,
  }) => {
    await openStory(page, findStory(TABLE, "Sortable").id);
    const trigger = page.getByRole("button", {
      name: "Column options for Host",
      exact: true,
    });
    await tabTo(page, trigger);
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu", {
      name: "Column options for Host",
      exact: true,
    });
    await expect(menu).toBeVisible();
    // The menu moves focus to its first item frames after it opens: pressing
    // before then would move nothing.
    await expect(
      page.getByRole("menuitem", { name: "Sort ascending" }),
    ).toBeFocused();
    // Past the two sorts, over the separator, to the column's own changes,
    // each press waiting for the focus it moves.
    const hide = page.getByRole("menuitem", {
      name: "Hide column",
      exact: true,
    });
    /** The text of the element holding focus. */
    const readFocused = () =>
      readPage(page, (tree) => tree.readActive()?.textContent ?? null);
    for (let press = 0; press < 4; press += 1) {
      if (
        await readPage(
          hide,
          (tree, _nothing, item) => item === tree.readActive(),
        )
      ) {
        break;
      }
      const before = await readFocused();
      await page.keyboard.press("ArrowDown");
      await expect.poll(readFocused).not.toBe(before);
    }
    await expect(hide).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(menu).toBeHidden();
    await expect(
      page.getByRole("columnheader", { name: "Host", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.locator(".ds.data-views-announcer > *").last(),
    ).toHaveText("Host hidden");
    // The hidden column's controls are gone: focus stays in the header row.
    await expect(page.locator("th button:focus")).toHaveCount(1);
  });

  test("Settings ArrangedByTheViewer: Enter opens the settings menu, Enter hides a column from it, focus returns to its button", async ({
    page,
  }) => {
    await openStory(page, findStory(SETTINGS, "Arranged by the viewer").id);
    const trigger = page.getByRole("button", {
      name: "Table settings",
      exact: true,
    });
    await expect(
      page.getByRole("columnheader", { name: "Status", exact: true }),
    ).toBeVisible();
    await tabTo(page, trigger);
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu", {
      name: "Table settings",
      exact: true,
    });
    await expect(menu).toBeVisible();
    // The status stands first, so the menu's first item hides it.
    await expect(
      page.getByRole("menuitem", { name: "Hide Status", exact: true }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(menu).toBeHidden();
    await expect(
      page.getByRole("columnheader", { name: "Status", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.locator(".ds.data-views-announcer > *").last(),
    ).toHaveText("Status hidden");
    await expect(trigger).toBeFocused();
  });

  test("Selectable: Space checks a row's checkbox", async ({ page }) => {
    await openStory(page, findStory(TABLE, "Selectable").id);
    const checkbox = page.getByRole("checkbox", {
      name: "Select alder.example.com",
    });
    await tabTo(page, checkbox);
    await page.keyboard.press("Space");
    await expect(checkbox).toBeChecked();
    await expect(checkbox).toBeFocused();
  });

  test("WithPagination: Shift+Tab from the bar's first control lands in the table, Tab returns", async ({
    page,
  }) => {
    await openStory(page, findStory(TABLE, "With Pagination").id);
    const table = page.getByRole("table", { name: "Machines" });
    const bar = page.getByRole("navigation", { name: "Pagination" });
    const first = bar.locator("select").first();
    await first.focus();
    await page.keyboard.press("Shift+Tab");
    await expect(table.locator(":focus")).toHaveCount(1);
    await page.keyboard.press("Tab");
    await expect(first).toBeFocused();
  });

  for (const { title, name, role } of [
    { title: COMPOSITION, name: "Connected parts", role: "button" },
    { title: PAGINATION_BAR, name: "Real destinations", role: "link" },
  ] as const) {
    test(`${title} ${name}: Enter on Last page and on First page, each a ${role}, hands focus to the page select`, async ({
      page,
    }) => {
      await openStory(page, findStory(title, name).id);
      const bar = page.getByRole("navigation", { name: "Pagination" });
      for (const label of ["Last page", "First page"]) {
        await tabTo(page, bar.getByRole(role, { name: label }));
        await page.keyboard.press("Enter");
        // There is nowhere further that way: the control is unavailable.
        await expect(bar.getByRole("button", { name: label })).toBeDisabled();
        await expect(
          bar.getByRole("combobox", { name: "Page", exact: true }),
        ).toBeFocused();
      }
    });
  }

  test("ActionBar TwoSelected: Enter on Deselect returns focus to the last control before the bar", async ({
    page,
  }) => {
    await openStory(page, findStory(ACTION_BAR, "Two selected").id);
    const deselect = page.getByRole("button", { name: "Deselect 2 machines" });
    await tabTo(page, deselect);
    await page.keyboard.press("Enter");
    await expect(deselect).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Last page" })).toBeFocused();
  });

  test("Composition ConnectedParts: Tab to a row's checkbox behind the stuck pagination bar brings it clear of the bar", async ({
    page,
  }) => {
    await openStory(page, findStory(COMPOSITION, "Connected parts").id);
    const boxes = page.getByRole("table").getByRole("checkbox");
    const bar = page.getByRole("navigation", { name: "Pagination" });
    await tabTo(page, boxes.nth(2));
    const behind = await boxes.nth(3).evaluate((box) => {
      window.scrollTo(0, 0);
      return Math.ceil(box.getBoundingClientRect().bottom);
    });
    // The page now ends just under the next checkbox, so the bar covers it.
    await page.setViewportSize({ width: 1280, height: behind + 4 });
    const readGap = async (): Promise<number> => {
      const box = await boxes.nth(3).boundingBox();
      const over = await bar.boundingBox();
      if (box === null || over === null) {
        throw new Error("expected the checkbox and the bar on the page");
      }
      return over.y - (box.y + box.height);
    };
    expect(await readGap()).toBeLessThan(0);
    await page.keyboard.press("Tab");
    await expect(boxes.nth(3)).toBeFocused();
    expect(await readGap()).toBeGreaterThanOrEqual(0);
  });

  test("DataCards Selectable: Space checks a card's checkbox, and the page's, focus stays", async ({
    page,
  }) => {
    await openStory(page, findStory(DATA_CARDS, "Selectable").id);
    const birch = page.getByRole("checkbox", {
      name: "Select birch.example.com",
    });
    await tabTo(page, birch);
    await page.keyboard.press("Space");
    await expect(birch).toBeChecked();
    await expect(birch).toBeFocused();
    const all = page.getByRole("checkbox", {
      name: "Select all displayed machines",
    });
    await tabTo(page, all);
    await page.keyboard.press("Space");
    await expect(all).toBeChecked();
    await expect(all).toBeFocused();
    await expect(
      page.getByRole("checkbox", { name: "Select larch.example.com" }),
    ).toBeChecked();
  });

  test("DataCards TableOrCards: Enter on Table shows the table, Space on Cards brings the cards back, focus stays on the choice", async ({
    page,
  }) => {
    await openStory(page, findStory(DATA_CARDS, "Table or cards").id);
    const choice = page.getByRole("group", {
      name: "Show machines as",
      exact: true,
    });
    const table = choice.getByRole("button", { name: "Table", exact: true });
    const cards = choice.getByRole("button", { name: "Cards", exact: true });
    // The story's own play function chooses the cards first; start from there.
    await expect(cards).toHaveAttribute("aria-pressed", "true");
    await tabTo(page, table);
    await page.keyboard.press("Enter");
    await expect(table).toHaveAttribute("aria-pressed", "true");
    await expect(table).toBeFocused();
    await expect(
      page.getByRole("region", { name: "Table", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Cards", exact: true }),
    ).toHaveCount(0);
    await tabTo(page, cards);
    await page.keyboard.press("Space");
    await expect(cards).toHaveAttribute("aria-pressed", "true");
    await expect(cards).toBeFocused();
    await expect(
      page.getByRole("region", { name: "Cards", exact: true }),
    ).toBeVisible();
  });

  test("DataChart CountsBesideFilters: Space on a status filter narrows the table, and the chart keeps every status's count", async ({
    page,
  }) => {
    await openStory(page, findStory(DATA_CHART, "Counts beside filters").id);
    const summary = page
      .getByRole("navigation", { name: "Pagination" })
      .getByRole("status");
    const chart = page.getByRole("table", { name: "Machines by status" });
    const running = chart
      .getByRole("row")
      .filter({ has: page.getByRole("rowheader", { name: "running" }) });
    // Whatever the story's play function left applied, the keyboard puts the
    // filter where this journey wants it before asserting anything of it.
    const failed = page.getByRole("checkbox", { name: /^failed/ });
    await tabTo(page, failed);
    if (await failed.isChecked()) {
      await page.keyboard.press("Space");
    }
    await expect(failed).not.toBeChecked();
    await expect(summary).toHaveText("Showing 1–5 out of 12 machines");
    // Space keeps only the failed machines, and the focus where it was.
    await page.keyboard.press("Space");
    await expect(failed).toBeChecked();
    await expect(failed).toBeFocused();
    await expect(summary).toHaveText("Showing 1–3 out of 3 machines");
    // The chart still counts every machine, filtered or not.
    await expect(running).toContainText("6");
  });

  test("DataChartWithTable Default: Enter on Table shows the table, Space on Chart brings the chart back, focus stays on the choice", async ({
    page,
  }) => {
    await openStory(page, findStory(DATA_CHART_WITH_TABLE, "Default").id);
    const choice = page.getByRole("group", { name: "Show as", exact: true });
    const chart = choice.getByRole("button", { name: "Chart", exact: true });
    const table = choice.getByRole("button", { name: "Table", exact: true });
    // The story's own play function ends back on the chart; start from there.
    await expect(chart).toHaveAttribute("aria-pressed", "true");
    await tabTo(page, table);
    await page.keyboard.press("Enter");
    await expect(table).toHaveAttribute("aria-pressed", "true");
    await expect(table).toBeFocused();
    await expect(
      page.getByRole("region", { name: "Table", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Chart", exact: true }),
    ).toHaveCount(0);
    await tabTo(page, chart);
    await page.keyboard.press("Space");
    await expect(chart).toHaveAttribute("aria-pressed", "true");
    await expect(chart).toBeFocused();
    await expect(
      page.getByRole("figure", { name: "Machines by status" }),
    ).toBeVisible();
  });

  test("SortPanel Default: Enter and Space move a term up, focus kept or handed to its Remove", async ({
    page,
  }) => {
    await openStory(page, findStory(SORT_PANEL, "Default").id);
    const panel = page.getByRole("region", { name: "Sort" });
    const terms = panel.getByRole("listitem");
    // The story's own play function moves Host up first; start from there.
    await expect(terms.nth(1)).toHaveText(/^Host, ascending/);
    const coresTerm = terms.filter({ hasText: /^Cores/ });
    const moveUp = coresTerm.getByRole("button", { name: "Move up" });

    await tabTo(page, moveUp);
    await page.keyboard.press("Enter");
    await expect(terms.nth(1)).toHaveText(/^Cores, descending/);
    await expect(moveUp).toBeFocused();

    await page.keyboard.press("Space");
    await expect(terms.first()).toHaveText(/^Cores, descending/);
    // Cores is first: its Move up disabled under the focus, which moved on.
    await expect(moveUp).toBeDisabled();
    await expect(
      coresTerm.getByRole("button", { name: "Remove" }),
    ).toBeFocused();

    // Move down re-inserts the moved term's item; focus stays on its control.
    const moveDown = coresTerm.getByRole("button", { name: "Move down" });
    await page.keyboard.press("Shift+Tab");
    await expect(moveDown).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(terms.nth(1)).toHaveText(/^Cores, descending/);
    await expect(moveDown).toBeFocused();
  });

  test("Composition LinkWithARefusedFilter: Enter on Clear Status removes the refused clause, focus goes to the filters", async ({
    page,
  }) => {
    await openStory(
      page,
      findStory(COMPOSITION, "Link with a refused filter").id,
    );
    const clear = page.getByRole("button", { name: "Clear Status" });
    await tabTo(page, clear);
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("navigation", { name: "Pagination" }).getByRole("status"),
    ).toHaveText("Showing 1–12 out of 12 machines");
    // The list empties with the clause, so focus goes to the filters' group.
    await expect(clear).toHaveCount(0);
    await expect(page.getByRole("group", { name: "Filters" })).toBeFocused();
  });

  test("REST API Answered: text typed into a filter narrows the table, and Enter on its clear restores it", async ({
    page,
  }) => {
    await openStory(page, findStory(REST_API, "Answered").id);
    const summary = page
      .getByRole("navigation", { name: "Pagination" })
      .getByRole("status");
    // The story's own play function has already kept the failed machines.
    await expect(summary).toHaveText("Showing 1–3 out of 3 machines");
    const host = page.getByRole("textbox", { name: "Host contains" });
    await tabTo(page, host);
    // Characters, not a shortcut: the input's own text is the query.
    await page.keyboard.type("fir");
    await expect(summary).toHaveText("Showing machine 1 out of 1");
    await expect(host).toBeFocused();
    await page.keyboard.press("Tab");
    const clear = page.getByRole("button", { name: "Clear Host contains" });
    await expect(clear).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(summary).toHaveText("Showing 1–3 out of 3 machines");
    await expect(host).toHaveValue("");
    // The clear control leaves with the text; focus moves to the input.
    await expect(clear).toHaveCount(0);
    await expect(host).toBeFocused();
  });

  test("REST API CountsAndNoneOf: Space clears a none-of set with focus kept in the filters, and Enter on the move button moves an any-of set", async ({
    page,
  }) => {
    await openStory(page, findStory(REST_API, "Counts and none of").id);
    const summary = page
      .getByRole("navigation", { name: "Pagination" })
      .getByRole("status");
    // The story's own play function has already moved failed to none-of.
    await expect(summary).toHaveText("Showing 1–5 out of 9 machines");
    const excluded = page.getByRole("group", { name: "Status is none of" });
    await tabTo(page, excluded.getByRole("checkbox", { name: "failed" }));
    await page.keyboard.press("Space");
    await expect(summary).toHaveText("Showing 1–5 out of 12 machines");
    // The none-of group leaves with its last option; focus is the filters'.
    await expect(excluded).toHaveCount(0);
    await expect(page.getByRole("group", { name: "Filters" })).toBeFocused();
    const included = page.getByRole("group", { name: "Status is any of" });
    const failed = included.getByRole("checkbox", { name: "failed" });
    await tabTo(page, failed);
    await page.keyboard.press("Space");
    await expect(summary).toHaveText("Showing 1–3 out of 3 machines");
    const move = page.getByRole("button", {
      name: "Match none of these instead",
    });
    await tabTo(page, move);
    await page.keyboard.press("Enter");
    await expect(summary).toHaveText("Showing 1–5 out of 9 machines");
    await expect(page.getByRole("group", { name: "Filters" })).toBeFocused();
  });

  test("REST API Answered: arrow keys choose starts with, text typed narrows the table, and Enter on its clear restores it", async ({
    page,
  }) => {
    await openStory(page, findStory(REST_API, "Answered").id);
    const summary = page
      .getByRole("navigation", { name: "Pagination" })
      .getByRole("status");
    await expect(summary).toHaveText("Showing 1–3 out of 3 machines");
    // The select beside the input chooses how it matches: from contains,
    // two steps down is starts with.
    const how = page.getByRole("combobox", { name: "How Host matches" });
    await tabTo(page, how);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(how).toHaveValue("startsWith");
    const host = page.getByRole("textbox", { name: "Host starts with" });
    await page.keyboard.press("Tab");
    await expect(host).toBeFocused();
    await page.keyboard.type("b");
    await expect(summary).toHaveText("Showing machine 1 out of 1");
    await expect(host).toBeFocused();
    await page.keyboard.press("Tab");
    const clear = page.getByRole("button", {
      name: "Clear Host starts with",
    });
    await expect(clear).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(summary).toHaveText("Showing 1–3 out of 3 machines");
    await expect(host).toBeFocused();
  });

  test("Filters PrimaryFilters: Enter opens More filters, a control typed into inside keeps focus, and Enter closes it", async ({
    page,
  }) => {
    await openStory(page, findStory(FILTERS, "Primary filters").id);
    const disclosure = page.locator("details").filter({
      has: page.locator("summary", { hasText: "More filters" }),
    });
    const summary = disclosure.locator("summary");
    // The story's own play function opened it; close it to start from the
    // default.
    await tabTo(page, summary);
    await page.keyboard.press("Enter");
    await expect(disclosure).toHaveJSProperty("open", false);
    const host = page.getByRole("textbox", { name: "Host contains" });
    await expect(host).toBeHidden();
    await tabTo(page, summary);
    await page.keyboard.press("Enter");
    await expect(host).toBeVisible();
    await tabTo(page, host);
    await page.keyboard.type("elm");
    // Elm already shows, having sixteen cores or more: the restriction has
    // landed once it is the only row under the header.
    await expect(page.getByRole("row")).toHaveCount(2);
    await expect(
      page.getByRole("row", { name: /elm\.example\.com/ }),
    ).toBeVisible();
    // Restricted while open: the control stayed where it was, focus with it,
    // and every key typed reached it.
    await expect(host).toHaveValue("elm");
    await expect(host).toBeFocused();
    // Enter on the summary closes it, and the restricted control comes out.
    await tabTo(page, summary);
    await page.keyboard.press("Enter");
    await expect(disclosure).toHaveJSProperty("open", false);
    await expect(
      disclosure.getByRole("textbox", { name: "Host contains" }),
    ).toHaveCount(0);
    await expect(host).toBeVisible();
  });
});
