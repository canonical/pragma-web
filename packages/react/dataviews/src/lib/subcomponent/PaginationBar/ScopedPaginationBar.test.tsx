import {
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import {
  createMachineProvider,
  machines,
} from "@canonical/dataviews-core/testing";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ScopedPaginationBar from "./ScopedPaginationBar.js";

describe("ScopedPaginationBar", () => {
  it("speaks the words and names it is handed", () => {
    const { provider } = createMachineProvider();
    render(
      <ScopedPaginationBar
        provider={provider}
        messages={resolveMessages()}
        names={resolveLabels(machines, {
          noun: { singular: "host", plural: "hosts" },
        })}
      />,
    );
    expect(screen.getByLabelText("Hosts per page")).toBeInTheDocument();
  });
});
