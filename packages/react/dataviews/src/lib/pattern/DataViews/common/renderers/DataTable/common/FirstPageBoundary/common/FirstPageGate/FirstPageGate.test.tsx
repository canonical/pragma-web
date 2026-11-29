import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createMachineProvider } from "../../../../../../../../../../../testing/index.js";
import FirstPageGate from "./FirstPageGate.js";

describe("FirstPageGate", () => {
  it("never holds its table once scripts run, even while the page pends", () => {
    const { provider } = createMachineProvider();
    provider.refresh();
    const onOpen = vi.fn();
    render(
      <FirstPageGate provider={provider} onOpen={onOpen}>
        <p>the table</p>
      </FirstPageGate>,
    );
    expect(provider.state.get().result.status).toBe("pending");
    expect(screen.getByText("the table")).toBeInTheDocument();
    expect(onOpen).toHaveBeenCalledOnce();
  });
});
