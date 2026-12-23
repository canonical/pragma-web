/**
 * The further conjuncts under a filter control: nothing while its address
 * holds one conjunct, a row for each beyond it otherwise, numbered for a
 * submission from 1, and how each operator's row reads.
 */

import {
  createCollection,
  createDataViewsProvider,
  declareCapabilities,
  type FilterHandle,
  type PredicateOperator,
} from "@canonical/dataviews-core";
import { readProviderHost } from "@canonical/dataviews-core/bindings";
import {
  createManualSource,
  createRecordingNavigation,
} from "@canonical/dataviews-core/testing";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  COUNTED_EXACTLY,
  createFakeChannel,
  expectNoAxeViolations,
  type IdentifiedRecord,
} from "../../../../../../../../../testing/index.js";
import DataViews from "../../../../../Provider.js";
import DataViewsFilters from "../../DataViewsFilters.js";
import FurtherConjuncts from "./FurtherConjuncts.js";

const collection = createCollection({
  identify: (row: IdentifiedRecord) => row.id,
  fields: [
    {
      field: "tags",
      kind: "choices",
      options: ["ex-gpu", "ex-nvme", "ex-ssd"],
    },
    { field: "cpu", kind: "number", min: 0, max: 64 },
    { field: "owner", kind: "presence" },
  ],
});

const capabilities = declareCapabilities(collection, {
  filter: { tags: true, cpu: true, owner: true },
  counts: COUNTED_EXACTLY,
});

/** A provider on a followed link. */
const follow = (href: string) =>
  createDataViewsProvider({
    collection,
    source: createManualSource<IdentifiedRecord>({ capabilities }).source,
    navigation: createRecordingNavigation({ href }).navigation,
  });

const mount = (href: string) => {
  const provider = follow(href);
  const view = render(
    <DataViews
      provider={provider}
      labels={{ fields: { tags: "Tags", cpu: "Cores" } }}
    >
      <DataViewsFilters />
    </DataViews>,
  );
  const release = provider.observe();
  return { provider, view, release };
};

/** Build a handle whose further conjuncts are the ones given. */
const buildHandle = (
  others: ReturnType<FilterHandle<unknown>["others"]["get"]>,
) => ({
  others: createFakeChannel(others),
});

describe("FurtherConjuncts", () => {
  it("draws nothing while the address holds one conjunct", () => {
    const { view, release } = mount("/machines?tags=ex-gpu&cpu__gte=4");
    expect(
      view.container.querySelector(".data-views-filters-further-conjuncts"),
    ).toBeNull();
    release();
  });

  it("draws a row for each further conjunct, in canonical order, after its control", async () => {
    const { view, release } = mount(
      "/machines?tags__isAny__2=ex-ssd&tags=ex-gpu&tags__isAny__1=ex-nvme&cpu__gte=8&cpu__gte__1=4",
    );
    const lists = [
      ...view.container.querySelectorAll(
        ".ds.data-views-filters-further-conjuncts",
      ),
    ];
    expect(
      lists.map((list) =>
        within(list as HTMLElement)
          .getAllByRole("listitem")
          .map((item) => item.firstChild?.textContent),
      ),
    ).toEqual([
      ["Tags is any of ex-nvme", "Tags is any of ex-ssd"],
      ["Cores from 8"],
    ]);
    // Each after the control it belongs to, the control still on its own.
    expect(lists.at(0)?.previousElementSibling).toHaveClass(
      "data-views-filters-choices",
    );
    expect(
      [
        ...view.container.querySelectorAll(
          'input[type="hidden"][name^="tags"]',
        ),
      ].map((input) => [
        input.getAttribute("name"),
        input.getAttribute("value"),
      ]),
    ).toEqual([
      ["tags__isAny__1", "ex-nvme"],
      ["tags__isAny__2", "ex-ssd"],
    ]);
    expect(screen.getByRole("checkbox", { name: "ex-gpu" })).toBeChecked();
    await expectNoAxeViolations(view.container);
    release();
  });

  it("reads each row as the control above it reads", () => {
    const provider = follow("/machines");
    const host = readProviderHost(provider);
    const readRowText = (
      operator: PredicateOperator,
      operands: readonly (string | number | boolean)[],
      unit?: string,
    ) => {
      const { container, unmount } = render(
        <DataViews provider={provider}>
          <FurtherConjuncts
            handle={buildHandle([{ nth: 1, operands }])}
            field="cpu"
            operator={operator}
            label="Cores"
            unit={unit}
            host={host}
            onLeave={() => {}}
          />
        </DataViews>,
      );
      const text = container.querySelector(".conjunct")?.textContent;
      unmount();
      return text;
    };
    expect(readRowText("isNone", ["ex-gpu"])).toBe("Cores is none of ex-gpu");
    expect(readRowText("lte", [8])).toBe("Cores to 8");
    // A bound with units names its base unit, as its control does.
    expect(readRowText("gte", [16_384], "MiB")).toBe("Cores from (MiB) 16384");
    expect(readRowText("contains", ["ex"])).toBe("Cores contains ex");
    expect(readRowText("notContains", ["ex"])).toBe(
      "Cores does not contain ex",
    );
    expect(readRowText("startsWith", ["ex"])).toBe("Cores starts with ex");
    expect(readRowText("endsWith", ["ex"])).toBe("Cores ends with ex");
    expect(readRowText("is", ["ex"])).toBe("Cores is ex");
    expect(readRowText("isNot", ["ex"])).toBe("Cores is not ex");
    // Presence reads as the field and its choice.
    expect(readRowText("isSet", [true])).toBe("Cores has a value");
    expect(readRowText("isSet", [false])).toBe("Cores has no value");
  });
  it("passes native props to its list, keeping its own class first", () => {
    const provider = follow("/machines");
    const { container } = render(
      <DataViews provider={provider}>
        <FurtherConjuncts
          handle={buildHandle([{ nth: 1, operands: [8] }])}
          field="cpu"
          operator="gte"
          label="Cores"
          host={readProviderHost(provider)}
          onLeave={() => {}}
          className="extra"
          data-testid="further"
        />
      </DataViews>,
    );
    const list = screen.getByTestId("further");
    expect(list.tagName).toBe("UL");
    expect(list.className).toBe(
      "ds data-views-filters-further-conjuncts extra",
    );
    expect(container.querySelector("li")?.className).toBe(
      "ds data-views-filters-further-conjunct",
    );
  });
});
