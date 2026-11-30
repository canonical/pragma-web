import {
  resolveLabels,
  resolveMessages,
} from "@canonical/dataviews-core/bindings";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  buildMachine,
  createMachineProvider,
  machines,
} from "../../../../../../../testing/index.js";
import ScopedDataCards from "./ScopedDataCards.js";

describe("ScopedDataCards", () => {
  it("names its fields and records by the names it is handed", () => {
    const { provider } = createMachineProvider({
      rows: [buildMachine("m-1", "alpha")],
    });
    render(
      <ScopedDataCards
        provider={provider}
        fields={[{ id: "name" }, { id: "status" }]}
        title="name"
        label="Machines"
        selectable
        messages={resolveMessages()}
        names={resolveLabels(machines, {
          noun: { singular: "host", plural: "hosts" },
          fields: { status: "State" },
        })}
      />,
    );
    expect(
      screen.getByRole("checkbox", { name: "Select all displayed hosts" }),
    ).toBeInTheDocument();
    expect(screen.getByText("State")).toBeInTheDocument();
  });
});
