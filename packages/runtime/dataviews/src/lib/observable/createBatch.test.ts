import { describe, expect, it } from "vitest";
import createBatch from "./createBatch.js";
import createChannel from "./createChannel.js";

describe("createBatch", () => {
  it("holds nothing while no move runs", () => {
    expect(createBatch().hold(() => {})).toBe(false);
  });

  it("makes every value readable before any listener hears, each once", () => {
    const batch = createBatch();
    const first = createChannel(0, { batch });
    const second = createChannel(0, { batch });
    const heard: string[] = [];
    first.subscribe(() => heard.push(`first:${first.get()}+${second.get()}`));
    second.subscribe(() => heard.push(`second:${first.get()}+${second.get()}`));
    const answer = batch.run(() => {
      first.set(1);
      second.set(1);
      // A move inside the move is part of the same commit.
      batch.run(() => first.set(2));
      expect(first.get()).toBe(2);
      expect(heard).toEqual([]);
      return "done";
    });
    expect(answer).toBe("done");
    // In the order each first changed.
    expect(heard).toEqual(["first:2+1", "second:2+1"]);
  });

  it("notifies at once a channel set while no move runs", () => {
    const batch = createBatch();
    const channel = createChannel(0, { batch });
    let heard = 0;
    channel.subscribe(() => {
      heard += 1;
    });
    channel.set(1);
    expect(heard).toBe(1);
  });

  it("lets a listener that moves again commit on its own, and notifies a move that throws", () => {
    const batch = createBatch();
    const source = createChannel(0, { batch });
    const follower = createChannel(0, { batch });
    const heard: number[] = [];
    source.subscribe(() => {
      batch.run(() => follower.set(source.get() * 10));
    });
    follower.subscribe(() => heard.push(follower.get()));
    expect(() =>
      batch.run(() => {
        source.set(1);
        throw new Error("move failed");
      }),
    ).toThrow("move failed");
    expect(heard).toEqual([10]);
  });
});
