import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Contained from "./Contained.js";
import silenceRenderErrors from "./silenceRenderErrors.js";

const Throws = (): never => {
  throw new Error("thrown");
};

describe("Contained", () => {
  it("draws its children while they render", () => {
    render(
      <Contained>
        <p>drawn</p>
      </Contained>,
    );
    expect(screen.getByText("drawn")).toBeInTheDocument();
  });

  it("draws what a render threw in their place", () => {
    silenceRenderErrors();
    render(
      <Contained>
        <Throws />
      </Contained>,
    );
    expect(screen.getByText("Error: thrown")).toBeInTheDocument();
  });
});
