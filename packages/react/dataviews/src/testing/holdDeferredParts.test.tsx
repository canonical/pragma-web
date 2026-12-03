import { render, screen } from "@testing-library/react";
import { describe, expect, it, onTestFinished } from "vitest";
import { deferPart } from "../lib/utils/index.js";
import holdDeferredParts from "./holdDeferredParts.js";

const Greeting = ({ name }: { name: string }) => `Hello ${name}`;

/** A hold the test releases, or its end does. */
const holdParts = () => {
  const hold = holdDeferredParts();
  onTestFinished(() => hold.release());
  return hold;
};

describe("holdDeferredParts", () => {
  it("holds a part in its fallback until released", async () => {
    const Part = deferPart(async () => Greeting, {
      name: "Greeting",
      fallback: "slot",
    });
    const hold = holdParts();
    const { container } = render(<Part name="Ada" />);
    expect(container.textContent).toBe("slot");
    await hold.release();
    expect(await screen.findByText("Hello Ada")).toBeInTheDocument();
  });

  it("holds again a part that already loaded", async () => {
    const Part = deferPart(async () => Greeting, {
      name: "Greeting",
      fallback: "slot",
    });
    await Part.load();
    const hold = holdParts();
    expect(Part.isLoaded()).toBe(false);
    const { container } = render(<Part name="Ada" />);
    expect(container.textContent).toBe("slot");
    await hold.release();
    expect(Part.isLoaded()).toBe(true);
    expect(await screen.findByText("Hello Ada")).toBeInTheDocument();
  });

  it("leaves a later hold in place when an earlier one is released", async () => {
    const Part = deferPart(async () => Greeting, {
      name: "Greeting",
      fallback: "slot",
    });
    const first = holdParts();
    const second = holdParts();
    // The earlier release settles only once the later hold lets go.
    const released = first.release();
    expect(Part.isLoaded()).toBe(false);
    await second.release();
    await released;
    expect(Part.isLoaded()).toBe(true);
  });

  it("loads every part again on release, as from a warm cache", async () => {
    const Part = deferPart(async () => Greeting, {
      name: "Greeting",
      fallback: "slot",
    });
    const hold = holdParts();
    expect(Part.isLoaded()).toBe(false);
    await hold.release();
    expect(Part.isLoaded()).toBe(true);
  });

  it("holds a part whose load is under way", async () => {
    const Part = deferPart(async () => Greeting, {
      name: "Greeting",
      fallback: "slot",
    });
    const underWay = Part.load();
    const hold = holdParts();
    await underWay;
    expect(Part.isLoaded()).toBe(false);
    const { container } = render(<Part name="Ada" />);
    expect(container.textContent).toBe("slot");
    await hold.release();
    expect(await screen.findByText("Hello Ada")).toBeInTheDocument();
  });
});
