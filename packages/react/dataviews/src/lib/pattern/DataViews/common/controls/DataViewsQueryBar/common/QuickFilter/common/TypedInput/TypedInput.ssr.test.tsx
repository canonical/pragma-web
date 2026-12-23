import { createRecordingNavigation } from "@canonical/dataviews-core/testing";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  createQuickFilterProvider,
  QuickFilterHost,
} from "../../../../../../../../../../../testing/index.js";
import DataViews from "../../../../../../../Provider.js";
import TypedInput from "./TypedInput.js";

/** The memory's lower bound, with a separator of `,`, as the server draws it. */
const renderInput = (hasAddress: boolean): string =>
  renderToString(
    <DataViews
      provider={createQuickFilterProvider(
        hasAddress
          ? {
              navigation: createRecordingNavigation({
                href: "/hosts?memory__gte=1536",
              }).navigation,
            }
          : { query: "memory__gte=1536" },
      )}
      messages={{ decimalSeparator: "," }}
    >
      <QuickFilterHost fields={["memory"]}>
        {(filter, filters) =>
          filter.arrangement === "button" &&
          filter.kind === "number" &&
          filter.inputs
            .filter(({ operator }) => operator === "gte")
            .map((input) => (
              <TypedInput
                key={input.id}
                kind={filter.kind}
                input={input}
                filters={filters}
              />
            ))
        }
      </QuickFilterHost>
    </DataViews>,
  );

describe("TypedInput SSR", () => {
  it("shows a number with a point in a form, as the wire reads it", () => {
    expect(renderInput(true)).toMatch(/value="1\.5.GiB"/);
  });

  it("shows it with the reader's separator outside a form", () => {
    expect(renderInput(false)).toMatch(/value="1,5.GiB"/);
  });
});
