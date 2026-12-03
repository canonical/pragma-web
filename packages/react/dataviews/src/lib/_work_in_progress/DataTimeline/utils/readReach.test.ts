import { createPage } from "@canonical/dataviews-core";
import { describe, expect, it } from "vitest";
import activity from "../../../../../testing/activity.js";
import createActivityProvider from "../../../../../testing/createActivityProvider.js";
import readReach from "./readReach.js";

const TWELVE = Array.from({ length: 12 }, (_unused, at) =>
  activity(`a-${at + 1}`, at + 1),
);

/** The reach a provider over twelve events reads, four to a page. */
const readOver = (counted: boolean) => {
  const { provider } = createActivityProvider({
    answer: ({ window: { page, size } }) => {
      const rows = TWELVE.slice((page - 1) * size, page * size);
      return counted
        ? createPage({ rows, matched: TWELVE.length })
        : createPage({ rows, more: page * size < TWELVE.length });
    },
  });
  provider.store.query.navigateWindow({ size: 4 });
  provider.refresh();
  return readReach(
    provider.store.query.state.get(),
    provider.store.answer.state.get(),
    provider.capabilities.pagination,
  );
};

describe("readReach", () => {
  it("says more exist past the page, counted as the source counts them", () => {
    expect(readOver(true)).toEqual({
      current: true,
      more: true,
      total: { kind: "exact", value: 12 },
    });
  });

  it("says more exist where the source only says so", () => {
    expect(readOver(false)).toMatchObject({
      more: true,
      total: { kind: "unknown" },
    });
  });
});
