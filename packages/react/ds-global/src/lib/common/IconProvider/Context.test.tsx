import { render, screen } from "@testing-library/react";
import { useContext } from "react";
import { describe, expect, it } from "vitest";
import Context from "./Context.js";
import createIconRegistry from "./createIconRegistry.js";

const Probe = () => (
  <span>{useContext(Context) === null ? "none" : "registry"}</span>
);

describe("Context", () => {
  it("holds no registry outside a provider", () => {
    render(<Probe />);
    expect(screen.getByText("none")).toBeInTheDocument();
  });

  it("carries the registry it is given", () => {
    render(
      <Context.Provider value={createIconRegistry()}>
        <Probe />
      </Context.Provider>,
    );
    expect(screen.getByText("registry")).toBeInTheDocument();
  });
});
