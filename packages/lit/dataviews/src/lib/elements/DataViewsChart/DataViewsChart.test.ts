import {
  createFailingSource,
  createPendingSource,
} from "@canonical/dataviews-core/testing";
import { html, nothing } from "lit";
import { describe, expect, it } from "vitest";
import {
  createRefreshingSource,
  createStoryProvider,
  drawPage,
  expectNoAxeViolations,
  flushUpdates,
  type StoryProviderConfig,
} from "../../../../testing/index.js";
import "./index.js";

const FACETS: StoryProviderConfig["facets"] = ["status", "cores"];

/** A chart over a provider of its own, which asks for both facets. */
const draw = ({
  type = "bar",
  field = "status",
  label = undefined as string | undefined,
  source = undefined as StoryProviderConfig["source"],
} = {}) => {
  const provider = createStoryProvider({ source, facets: FACETS });
  const page = drawPage(
    html`<ds-data-views-chart
      type=${type}
      field=${field}
      label=${label ?? nothing}
      .provider=${provider}
    ></ds-data-views-chart>`,
  );
  const root = page.querySelector("ds-data-views-chart")?.shadowRoot;
  if (root == null) throw new Error("expected the chart");
  return {
    page,
    root,
    provider,
    readCounts: (): Readonly<Record<string, string>> =>
      Object.fromEntries(
        [...root.querySelectorAll(".data tbody tr")].map((row) => [
          row.querySelector("th")?.textContent ?? "",
          row.querySelector("td")?.textContent ?? "",
        ]),
      ),
    keepFailed: () => {
      provider.store.query.setPredicate({
        field: "status",
        operator: "isAny",
        operands: ["failed"],
      });
      flushUpdates(page);
    },
  };
};

describe("ds-data-views-chart", () => {
  it("draws a figure captioned by its label, or by its field's label", () => {
    const { root } = draw({ label: "Machines by status" });
    const figure = root.querySelector("figure.ds.data-chart");

    expect(
      root.getElementById(figure?.getAttribute("aria-labelledby") ?? "")
        ?.textContent,
    ).toBe("Machines by status");
    expect(figure?.getAttribute("aria-busy")).toBe("false");
    expect(draw().root.querySelector("figcaption")?.textContent).toBe("Status");
  });

  it("keeps its own field's counts as a filter narrows the rows", () => {
    const { readCounts, keepFailed } = draw();
    expect(readCounts()).toEqual({ running: "6", failed: "3", pending: "3" });

    keepFailed();

    // A facet lifts its own field's filter.
    expect(readCounts().running).toBe("6");
  });

  it("draws a range again as a filter narrows it", () => {
    const { root, keepFailed } = draw({ type: "range", field: "cores" });
    const readName = () =>
      root.querySelector("svg.chart")?.getAttribute("aria-label");
    expect(readName()).toBe("Cores: a range chart from 2 to 64");

    keepFailed();

    expect(readName()).toBe("Cores: a range chart from 2 to 8");
  });

  it("keeps its last drawing in view, and from assistive technology, while the next is on its way", () => {
    const { root, keepFailed } = draw({ source: createRefreshingSource });
    const figure = root.querySelector("figure");
    const drawing = root.querySelector(".drawing");
    expect(drawing?.hasAttribute("aria-hidden")).toBe(false);
    expect(root.querySelector(".status")).toBeNull();

    keepFailed();

    expect(figure?.getAttribute("aria-busy")).toBe("true");
    expect(root.querySelector(".status")?.textContent).toBe("Loading…");
    expect(root.querySelector(".drawing")).toBe(drawing);
    expect(drawing?.getAttribute("aria-hidden")).toBe("true");
  });

  it("says that it is loading and draws nothing, and says why it failed, politely", () => {
    const pending = draw({ source: createPendingSource }).root;
    expect(pending.querySelector(".status")?.textContent).toBe("Loading…");
    expect(pending.querySelector(".drawing")).toBeNull();

    const failed = draw({ source: createFailingSource }).root;
    expect(failed.querySelector('[role="status"]')?.textContent).toMatch(
      /^This chart could not be loaded: /,
    );
    expect(failed.querySelector(".drawing")).toBeNull();
  });

  it("throws as it draws what it cannot", () => {
    expect(() => draw({ type: "range", field: "status" })).toThrow(
      '<ds-data-views-chart> of type "range" draws a number field, and "status" is not one',
    );
    expect(() => draw({ field: "owner" })).toThrow(
      '<ds-data-views-chart> names "owner", which the source does not facet',
    );
    expect(() => draw({ field: "cores" })).toThrow(
      '<ds-data-views-chart> of type "bar" draws values, and "cores" is a range',
    );
    expect(() => draw({ type: "pie" })).toThrow(
      '<ds-data-views-chart> requires a type, "bar" or "range"',
    );
  });

  it("breaks no accessibility rule, as bars, as a range and while loading", async () => {
    await expectNoAxeViolations(draw({ label: "Machines by status" }).page);
    await expectNoAxeViolations(draw({ type: "range", field: "cores" }).page);
    await expectNoAxeViolations(draw({ source: createPendingSource }).page);
  });
});
