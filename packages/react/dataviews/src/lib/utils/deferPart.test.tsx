import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import deferPart from "./deferPart.js";

/** A load the test settles. */
const createLoad = () => {
  const settle: {
    resolve: (component: (props: { name: string }) => string) => void;
    reject: (error: Error) => void;
  } = { resolve: () => {}, reject: () => {} };
  const promise = new Promise<(props: { name: string }) => string>(
    (resolve, reject) => {
      settle.resolve = resolve;
      settle.reject = reject;
    },
  );
  return { load: () => promise, settle };
};

const Greeting = ({ name }: { name: string }) => `Hello ${name}`;

describe("deferPart", () => {
  it("draws its fallback until the code loads, then the part", async () => {
    const { load, settle } = createLoad();
    const Part = deferPart(load, {
      name: "Greeting",
      fallback: <span>slot</span>,
    });
    render(<Part name="Ada" />);
    expect(screen.getByText("slot")).toBeInTheDocument();
    expect(Part.isLoaded()).toBe(false);
    await act(async () => settle.resolve(Greeting));
    expect(await screen.findByText("Hello Ada")).toBeInTheDocument();
    expect(screen.queryByText("slot")).toBeNull();
    expect(Part.isLoaded()).toBe(true);
  });

  it("keeps the fallback when the load fails", async () => {
    const { load, settle } = createLoad();
    const Part = deferPart(load, {
      name: "Greeting",
      fallback: <span>slot</span>,
    });
    render(<Part name="Ada" />);
    await act(async () => settle.reject(new Error("offline")));
    expect(Part.isLoaded()).toBe(true);
    expect(screen.getByText("slot")).toBeInTheDocument();
  });

  it("shares one load between `load` and the render", async () => {
    let calls = 0;
    const Part = deferPart(
      async () => {
        calls += 1;
        return Greeting;
      },
      { name: "Greeting" },
    );
    const first = Part.load();
    expect(Part.load()).toBe(first);
    await first;
    const { container } = render(<Part name="Ada" />);
    expect(container.textContent).toBe("Hello Ada");
    expect(calls).toBe(1);
  });

  it("draws nothing before the code loads without a fallback", () => {
    const { load } = createLoad();
    const Part = deferPart(load, { name: "Greeting" });
    const { container } = render(<Part name="Ada" />);
    expect(container.innerHTML).toBe("");
  });

  it("draws the fallback at once for a part whose load failed before", async () => {
    const Part = deferPart(
      async (): Promise<typeof Greeting> => {
        throw new Error("offline");
      },
      { name: "Greeting", fallback: <span>slot</span> },
    );
    await Part.load();
    render(<Part name="Ada" />);
    expect(screen.getByText("slot")).toBeInTheDocument();
  });

  it("is named for the developer tools", () => {
    const { load } = createLoad();
    expect(deferPart(load, { name: "Greeting" }).displayName).toBe(
      "Deferred(Greeting)",
    );
  });

  it("draws a fallback drawn from the part's props", () => {
    const { load } = createLoad();
    const Part = deferPart(load, {
      name: "Greeting",
      fallback: ({ name }) => <span>{name}'s slot</span>,
    });
    render(<Part name="Ada" />);
    expect(screen.getByText("Ada's slot")).toBeInTheDocument();
  });

  it("keeps a fallback drawn from the props when the load fails", async () => {
    const { load, settle } = createLoad();
    const Part = deferPart(load, {
      name: "Greeting",
      fallback: ({ name }) => <span>{name}'s slot</span>,
    });
    render(<Part name="Ada" />);
    await act(async () => settle.reject(new Error("offline")));
    expect(screen.getByText("Ada's slot")).toBeInTheDocument();
  });
});
