import { describe, expect, it, vi } from "vitest";
import { installFakeClock } from "../../../testing/index.js";
import createAnnouncer from "./createAnnouncer.js";

/** An observed announcer on a faked clock, read by its words. */
const createSpeaker = (config?: Parameters<typeof createAnnouncer>[0]) => {
  installFakeClock();
  const announcer = createAnnouncer(config);
  const stop = announcer.observe();
  const listWords = () => announcer.state.get().map(({ words }) => words);
  return { announcer, stop, listWords };
};

describe("createAnnouncer", () => {
  it("joins the words of one moment, each text once", () => {
    const { announcer, listWords } = createSpeaker();
    for (const words of ["one", "two", "one"]) announcer.announce(words);
    expect(listWords()).toEqual([]);
    vi.advanceTimersByTime(100);
    expect(listWords()).toEqual([["one", "two"]]);
  });

  it("replaces a topic's waiting words with its later ones", () => {
    const { announcer, listWords } = createSpeaker();
    const [topic, other] = ["ordering", "sort-refusal"] as const;
    announcer.announce("loading", topic);
    announcer.announce("sorted", other);
    announcer.announce("loaded", topic);
    vi.advanceTimersByTime(100);
    expect(listWords()).toEqual([["sorted", "loaded"]]);
  });

  it("clears each announcement once it had time to be read", () => {
    const { announcer, listWords } = createSpeaker();
    announcer.announce("one");
    vi.advanceTimersByTime(1000);
    announcer.announce("two");
    vi.advanceTimersByTime(100);
    expect(listWords()).toEqual([["one"], ["two"]]);
    const ids = announcer.state.get().map(({ id }) => id);
    expect(new Set(ids).size).toBe(2);
    vi.advanceTimersByTime(6000);
    expect(listWords()).toEqual([["two"]]);
    vi.advanceTimersByTime(1000);
    expect(listWords()).toEqual([]);
  });

  it("shows the last announcement alone where asked", () => {
    const { announcer, listWords } = createSpeaker({ latestOnly: true });
    announcer.announce("one");
    vi.advanceTimersByTime(100);
    announcer.announce("two");
    vi.advanceTimersByTime(100);
    expect(listWords()).toEqual([["two"]]);
    vi.advanceTimersByTime(7000);
    expect(listWords()).toEqual([]);
  });

  it("says nothing while nobody observes, nor what waited then", () => {
    const { announcer, stop, listWords } = createSpeaker();
    const stopSecond = announcer.observe();
    announcer.announce("said");
    stop();
    stop();
    vi.advanceTimersByTime(100);
    expect(listWords()).toEqual([["said"]]);
    announcer.announce("waiting");
    stopSecond();
    expect(listWords()).toEqual([]);
    announcer.announce("unheard");
    announcer.observe()();
    announcer.observe();
    vi.advanceTimersByTime(7100);
    expect(listWords()).toEqual([]);
  });
});
