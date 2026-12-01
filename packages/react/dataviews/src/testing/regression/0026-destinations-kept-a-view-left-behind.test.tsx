/**
 * Regression: a form's destination follows the open view as well as the
 * query.
 *
 * Before the fix, a destination followed the applied query and the
 * location, never the open view. Back from `view=x&status=failed` to
 * `status=failed` moves the view alone: the query does not move, and the
 * search form and the pagination had heard the location before the provider
 * adopted it, so their hidden fields and links kept `view=x` — a submission
 * or a click without scripts reopened the view the reader had left.
 */

import {
  createRecordingNavigation,
  createStandInViewStore,
} from "@canonical/dataviews-core/testing";
import { act, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { buildMachine, createMachineProvider } from "../../../testing/index.js";
import {
  DataViews,
  DataViewsPagination,
  DataViewsSearch,
} from "../../lib/pattern/DataViews/index.js";

describe("regression 0026 — destinations kept a view left behind", () => {
  it("drops the view from the search form and the pagination when the location leaves it", () => {
    const navigation = createRecordingNavigation({
      href: "/machines?view=x&status=failed&page=1&size=50",
    }).navigation;
    const { provider } = createMachineProvider({
      navigation,
      rows: [buildMachine("m1", "one"), buildMachine("m2", "two")],
      // The listing still loading: nothing yet says whether the view exists.
      views: createStandInViewStore({ list: () => new Promise(() => {}) }),
    });
    const { container } = render(
      <DataViews provider={provider}>
        <DataViewsSearch label="Search machines" />
        <DataViewsPagination />
      </DataViews>,
    );
    // The search form's hidden view field: any outside the pagination.
    const querySearchView = () =>
      [...container.querySelectorAll('input[type="hidden"][name="view"]')].find(
        (input) => input.closest("nav") === null,
      ) ?? null;
    const queryPaginationView = () =>
      container
        .querySelector("nav")
        ?.querySelector('input[name="view"], a[href*="view=x"]') ?? null;
    expect(querySearchView()).not.toBeNull();
    expect(queryPaginationView()).not.toBeNull();

    act(() => {
      navigation.navigate(new URLSearchParams("status=failed&page=1&size=50"), {
        history: "replace",
      });
    });

    expect(querySearchView()).toBeNull();
    expect(queryPaginationView()).toBeNull();
  });
});
