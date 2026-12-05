import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { holdPartsForTest } from "../../testing/index.js";
import { deferPart } from "../lib/utils/index.js";

const Greeting = ({ name }: { name: string }) => `Hello ${name}`;

describe("holdDeferredParts", () => {
  it("holds a part in its fallback until released", async () => {
    const Part = deferPart(async () => Greeting, {
      name: "Greeting",
      fallback: "slot",
    });
    const hold = holdPartsForTest();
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
    const hold = holdPartsForTest();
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
    const first = holdPartsForTest();
    const second = holdPartsForTest();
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
    const hold = holdPartsForTest();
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
    const hold = holdPartsForTest();
    await underWay;
    expect(Part.isLoaded()).toBe(false);
    const { container } = render(<Part name="Ada" />);
    expect(container.textContent).toBe("slot");
    await hold.release();
    expect(await screen.findByText("Hello Ada")).toBeInTheDocument();
  });
});
