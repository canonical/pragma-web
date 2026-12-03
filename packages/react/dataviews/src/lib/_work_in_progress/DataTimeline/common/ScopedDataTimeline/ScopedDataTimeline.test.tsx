import {
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ACTIVITY_MAPPING,
  ACTIVITY_PAGE,
} from "../../../../../../testing/activities.js";
import createActivityProvider from "../../../../../../testing/createActivityProvider.js";
import { ScopedDataTimeline } from "./index.js";

describe("ScopedDataTimeline", () => {
  it("draws the provider's records as events, in order", () => {
    const { provider } = createActivityProvider({ rows: ACTIVITY_PAGE });
    render(
      <ScopedDataTimeline
        provider={provider}
        mapping={ACTIVITY_MAPPING}
        label="Activity"
        messages={resolveMessages()}
        names={resolveLabels(provider.collection)}
      />,
    );
    expect(
      screen.getByRole("region", { name: "Activity" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
  });
});
