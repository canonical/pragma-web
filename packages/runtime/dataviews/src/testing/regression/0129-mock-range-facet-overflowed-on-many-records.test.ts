/**
 * Regression: the mock endpoints bound a range facet over any number of
 * records.
 *
 * Before the fix, the least and greatest cores were found by spreading every
 * value into Math.min and Math.max, which overflows the call stack once the
 * values number in the hundreds of thousands: the recipe a reader copies
 * failed on a real inventory. The values are now folded one at a time.
 */

import { describe, expect, it } from "vitest";
import answerFetches from "../../../testing/bindings/answerFetches.js";
import requestRest from "../../../testing/bindings/requestRest.js";
import { createExampleApi } from "../../../testing/examples/machines/api/index.js";

const RECORD_COUNT = 200_000;

describe("regression 0129 — mock range facet overflowed on many records", () => {
  it("bounds the cores of two hundred thousand records", async () => {
    // Built within the case, so a run that filters it out pays nothing.
    answerFetches(
      createExampleApi(
        Array.from({ length: RECORD_COUNT }, (_unused, at) => ({
          id: `m${at}`,
          cores: at,
        })),
      ),
    );
    const { body } = await requestRest("live", "size=1&facet=cores");
    expect(body).toMatchObject({
      matched: RECORD_COUNT,
      facets: { cores: { kind: "range", min: 0, max: RECORD_COUNT - 1 } },
    });
  });
});
