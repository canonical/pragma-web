import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createMachineProvider } from "../../../../../../../../../testing/index.js";
import FirstPageBoundary from "./FirstPageBoundary.js";

describe("FirstPageBoundary", () => {
  it("draws its table at once on the client, observing the provider while mounted", () => {
    const { provider, source } = createMachineProvider();
    const { unmount } = render(
      <FirstPageBoundary provider={provider}>
        <p>the table</p>
      </FirstPageBoundary>,
    );
    // Pending, yet drawn: once scripts run nothing waits for the page.
    expect(provider.state.get().result.status).toBe("pending");
    expect(screen.getByText("the table")).toBeInTheDocument();
    expect(source.calls).toHaveLength(1);
    unmount();
    expect(source.readLatest().releases).toBe(1);
  });

  it("hands over the latest table once it has drawn one", () => {
    const { provider } = createMachineProvider();
    const { rerender } = render(
      <FirstPageBoundary provider={provider}>
        <p>the first table</p>
      </FirstPageBoundary>,
    );
    rerender(
      <FirstPageBoundary provider={provider}>
        <p>the latest table</p>
      </FirstPageBoundary>,
    );
    expect(screen.getByText("the latest table")).toBeInTheDocument();
  });
});
