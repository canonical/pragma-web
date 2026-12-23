import { createMachineSource } from "@canonical/dataviews-core/testing";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SERVER_BACKED_PARTS } from "./constants.js";
import ServerBackedMachines from "./ServerBackedMachines.js";

describe("ServerBackedMachines", () => {
  it("draws the search, the filters, the table and its pagination over one provider", async () => {
    render(<ServerBackedMachines source={createMachineSource} />);
    expect(
      screen.getByRole("searchbox", { name: SERVER_BACKED_PARTS.searchLabel }),
    ).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Filters" })).toBeInTheDocument();
    const table = screen.getByRole("table", {
      name: SERVER_BACKED_PARTS.tableLabel,
    });
    // The first page of five, from the source given.
    expect(await screen.findAllByRole("row")).toHaveLength(6);
    expect(table).toHaveAttribute("aria-busy", "false");
    const footer = table.nextElementSibling;
    if (!(footer instanceof HTMLElement)) {
      throw new Error("expected a footer after the table");
    }
    expect(footer).toHaveClass("footer");
    expect(within(footer).getByRole("navigation")).toBeInTheDocument();
  });

  it("speaks the messages given", () => {
    render(
      <ServerBackedMachines
        source={createMachineSource}
        messages={{ filters: "Filtres" }}
      />,
    );
    expect(screen.getByRole("group", { name: "Filtres" })).toBeInTheDocument();
  });
});
