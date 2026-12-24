import {
  createMachineSource,
  type Machine,
  machineCollection,
} from "@canonical/dataviews-core/testing";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import {
  attachServerPage,
  createStoryProvider,
  drawPage,
  expectNoAxeViolations,
  renderGuidePage,
  renderOnServer,
  settlePage,
  startScripts,
} from "../../../../testing/index.js";
import { createColumns } from "../../../index.js";
import "../../../lib/elements/DataViews/index.js";
import "../../../lib/elements/DataViewsTable/index.js";
import "./common/ConnectedRecordList.js";
import "./common/StatusList.js";

const provide = () => createStoryProvider({ query: "page=1&size=5" });

const nameMachine = ({ name }: Machine): string => name;

/** Everything a page holds under a tag's shadow root that matches. */
const findIn = <TElement extends Element = HTMLElement>(
  page: HTMLElement,
  tag: string,
  selector: string,
): TElement[] => [
  ...(page
    .querySelector(tag)
    ?.shadowRoot?.querySelectorAll<TElement>(selector) ?? []),
];

describe("the lists of the renderer guide", () => {
  it("take over a server's page as the server drew it, keep its rows, and then draw their controls", async () => {
    const provider = provide();
    const page = attachServerPage(renderOnServer("guide", { provider }));
    const plain = findIn(page, "docs-plain-list", "li");
    const rows = findIn(page, "docs-record-list", "li");
    expect(plain).toHaveLength(5);
    expect(rows).toHaveLength(5);
    expect(findIn(page, "docs-record-list", "input, button")).toEqual([]);

    // Throws where an element's first drawing is not the server's.
    startScripts(page, renderGuidePage({ provider }));
    await settlePage(page);

    expect(findIn(page, "docs-plain-list", "li")).toEqual(plain);
    expect(findIn(page, "docs-record-list", "li")).toEqual(rows);
    expect(findIn(page, "docs-record-list", "input")).toHaveLength(5);
    expect(findIn(page, "docs-record-list", "button")).toHaveLength(2);
  });

  it("share a root's selection with its table", async () => {
    const page = drawPage(
      html`<ds-data-views .provider=${provide()}
        ><docs-connected-record-list
          label="Machines"
          selectable
          .nameRecord=${nameMachine}
        ></docs-connected-record-list
        ><ds-data-views-table
          label="Machine table"
          selectable
          .columns=${createColumns({
            collection: machineCollection,
            columns: [{ field: "name" }],
          })}
        ></ds-data-views-table
      ></ds-data-views>`,
    );
    await settlePage(page);

    findIn(page, "docs-connected-record-list", "input").at(1)?.click();
    await settlePage(page);

    expect(
      findIn<HTMLInputElement>(page, "ds-data-views-table", "tbody input").map(
        ({ checked }) => checked,
      ),
    ).toEqual([false, true, false, false, false]);
    await expectNoAxeViolations(page);
  });

  it("break no accessibility rule, with their controls, a refused sort and a status", async () => {
    const refusing = createStoryProvider({
      query: "page=1&size=5",
      source: () => ({
        ...createMachineSource(),
        listRefusals: ({ slice }) =>
          slice.sort.length === 0
            ? []
            : [
                {
                  part: "sort",
                  code: "unsupported-combination",
                  field: "name",
                  operator: null,
                  reason: "the index is rebuilding",
                },
              ],
      }),
    });
    const page = drawPage(
      html`${renderGuidePage({ provider: refusing })}<docs-status-list
          label="No machines"
          .provider=${createStoryProvider({ query: "q=nothing-matches" })}
          .nameRecord=${nameMachine}
        ></docs-status-list>`,
    );
    await settlePage(page);
    findIn(page, "docs-record-list", "button").at(0)?.click();
    await settlePage(page);
    expect(
      findIn(page, "docs-record-list", "[role=status]").at(0)?.textContent,
    ).toBe("Sort unchanged: the index is rebuilding.");

    await expectNoAxeViolations(page);
  });
});
