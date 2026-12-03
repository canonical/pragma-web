import { resolveMessages } from "@canonical/dataviews-core/bindings";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  ACTIVITY_MAPPING,
  ACTIVITY_PAGE,
} from "../../../../../../testing/activities.js";
import createActivityProvider from "../../../../../../testing/createActivityProvider.js";
import { ScopedTimeline } from "./index.js";

describe("ScopedTimeline", () => {
  it("draws the provider's records as events, in order", () => {
    const { provider } = createActivityProvider({ rows: ACTIVITY_PAGE });
    render(
      <ScopedTimeline
        provider={provider}
        mapping={ACTIVITY_MAPPING}
        label="Activity"
        messages={resolveMessages()}
        announce={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("region", { name: "Activity" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
  });
});
