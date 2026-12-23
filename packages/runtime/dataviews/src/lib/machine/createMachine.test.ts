import { describe, expect, it, vi } from "vitest";
import createMachine from "./createMachine.js";

/** A machine over one number, which counts what it is asked. */
const createCounter = () => {
  let count = 0;
  const calls: string[] = [];
  const machine = createMachine({
    read: () => ({ half: Math.floor(count / 2) }),
    follow: () => {
      calls.push("follow");
      return () => void calls.push("unfollow");
    },
    catchUp: () => void calls.push("catchUp"),
    rest: () => void calls.push("rest"),
  });
  const heard = vi.fn();
  machine.state.subscribe(heard);
  const add = machine.command((by: number) => {
    count += by;
    return count;
  });
  return { machine, calls, heard, add };
};

describe("createMachine", () => {
  it("publishes only what changed what it shows", () => {
    const { machine, heard, add } = createCounter();
    const before = machine.state.get();
    expect(add(1)).toBe(1);
    expect(heard).not.toHaveBeenCalled();
    expect(machine.state.get()).toBe(before);
    add(1);
    expect(heard).toHaveBeenCalledOnce();
    expect(machine.state.get()).toEqual({ half: 1 });
  });

  it("reads before it observes, so what observing changes is published", () => {
    let isObserved = false;
    const machine = createMachine({
      read: () => ({ isObserved }),
      follow: () => () => {},
      catchUp: () => {
        isObserved = true;
      },
      rest: () => {},
    });
    const heard = vi.fn();
    machine.state.subscribe(heard);
    // Nobody read the state before.
    machine.observe();
    expect(heard).toHaveBeenCalledOnce();
    expect(machine.state.get()).toEqual({ isObserved: true });
  });

  it("hands an object on whole where a machine compares by identity", () => {
    let column = { id: "name", header: ["Name"] };
    const machine = createMachine({
      read: () => ({ column }),
      follow: () => () => {},
      catchUp: () => {},
      rest: () => {},
      keep: (previous, next) =>
        previous.column === next.column ? previous : next,
    });
    const before = machine.state.get();
    machine.publish();
    expect(machine.state.get()).toBe(before);
    column = { id: "name", header: ["Name"] };
    machine.publish();
    expect(machine.state.get().column).toBe(column);
  });

  it("publishes once for commands inside a command", () => {
    const { machine, heard, add } = createCounter();
    machine.command(() => {
      add(2);
      add(2);
      machine.publish();
      expect(machine.isCommanding()).toBe(true);
      expect(heard).not.toHaveBeenCalled();
    })();
    expect(machine.isCommanding()).toBe(false);
    expect(heard).toHaveBeenCalledOnce();
  });

  it("publishes what a command did before it threw", () => {
    const { machine, heard, add } = createCounter();
    const run = machine.command(() => {
      add(2);
      throw new Error("no such control");
    });
    expect(run).toThrow("no such control");
    expect(heard).toHaveBeenCalledOnce();
    expect(machine.isCommanding()).toBe(false);
  });

  it("follows once for every observer, and rests after the last", () => {
    const { machine, calls } = createCounter();
    expect(machine.wasObserved()).toBe(false);
    const stops = [machine.observe(), machine.observe()];
    expect(calls).toEqual(["follow", "catchUp"]);
    stops.at(0)?.();
    stops.at(0)?.();
    expect(calls).toHaveLength(2);
    stops.at(1)?.();
    expect(calls.slice(2)).toEqual(["unfollow", "rest"]);
    machine.observe();
    expect(calls.slice(4)).toEqual(["follow", "catchUp"]);
    expect(machine.wasObserved()).toBe(true);
  });

  it("follows for the next observer where the first could not", () => {
    const follow = vi.fn(() => () => {});
    follow.mockImplementationOnce(() => {
      throw new Error("the adapter refused");
    });
    const catchUp = vi.fn();
    const machine = createMachine({
      read: () => ({}),
      follow,
      catchUp,
      rest: () => {},
    });
    expect(machine.observe).toThrow("the adapter refused");
    expect(machine.wasObserved()).toBe(false);
    machine.observe();
    expect(follow).toHaveBeenCalledTimes(2);
    expect(catchUp).toHaveBeenCalledOnce();
  });

  it("stops telling a listener that left, and only that one", () => {
    const { machine, heard, add } = createCounter();
    const stop = machine.state.subscribe(heard);
    add(2);
    expect(heard).toHaveBeenCalledTimes(2);
    stop();
    add(2);
    expect(heard).toHaveBeenCalledTimes(3);
  });
});
