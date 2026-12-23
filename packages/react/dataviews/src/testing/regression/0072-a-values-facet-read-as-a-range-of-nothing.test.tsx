/**
 * The range chart read a facet of values — which a source should never answer
 * for a number field — as a range with no ends, and said no matching record
 * held a value. That is false: the records hold values the source counted
 * rather than measured. A facet of the wrong kind is refused, as the bar
 * chart refuses a range.
 */

import { createPage } from "@canonical/dataviews-core";
import { buildMachine } from "@canonical/dataviews-core/testing";
import { act, render } from "@testing-library/react";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { createFacetedManual } from "../../../testing/index.js";
import { DataChart } from "../../lib/pattern/DataViews/common/renderers/DataChart/index.js";

describe("regression 0072 — a values facet read as a range of nothing", () => {
  it("is refused rather than drawn as no value at all", () => {
    // React reports the thrown render to the console before rethrowing it.
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => {
      errors.mockRestore();
    });
    const { provider, source } = createFacetedManual();
    const draw = (): void => {
      render(
        <DataChart
          type="range"
          provider={provider}
          field="cores"
          label="Cores"
        />,
      );
    };
    draw();
    expect(() => {
      act(() => {
        source.readLatest().deliver({
          status: "succeeded",
          page: createPage({
            rows: [buildMachine("m-1", "alpha")],
            matched: 1,
            facets: {
              cores: {
                kind: "values",
                values: [{ value: 4, count: { kind: "exact", value: 1 } }],
              },
            },
          }),
        });
      });
    }).toThrow(
      'DataChart of type "range" draws a range, and "cores" holds values',
    );
  });
});
