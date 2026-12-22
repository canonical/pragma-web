import type { ReadonlyChannel } from "@canonical/dataviews-core";
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import useDataViewsValue from "./useDataViewsValue.svelte.js";

/** A channel that counts its subscriptions. */
const createCounted = <T>(initial: T) => {
  let current = initial;
  const listeners = new Set<() => void>();
  let taken = 0;
  const channel: ReadonlyChannel<T> = {
    get: () => current,
    subscribe(listener) {
      taken += 1;
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  return {
    channel,
    set(next: T) {
      current = next;
      for (const listener of [...listeners]) listener();
    },
    get live() {
      return listeners.size;
    },
    get taken() {
      return taken;
    },
  };
};

const microtasks = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("useDataViewsValue", () => {
  it("runs its reader only when the selection moves, on one subscription", async () => {
    const source = createCounted({ page: 1, noise: 0 });
    const seen: number[] = [];
    const stop = $effect.root(() => {
      const page = useDataViewsValue(() => source.channel, {
        select: (value) => value.page,
      });
      $effect(() => {
        seen.push(page.current);
      });
      $effect(() => {
        page.current;
      });
    });
    flushSync();
    source.set({ page: 1, noise: 1 });
    flushSync();
    source.set({ page: 2, noise: 1 });
    flushSync();
    await microtasks();
    expect(seen).toEqual([1, 2]);
    expect(source.live).toBe(1);
    expect(source.taken).toBe(1);
    stop();
    await microtasks();
    expect(source.live).toBe(0);
  });

  it("keeps one reference while isEqual says the selection is the same", () => {
    const source = createCounted({ ids: ["a"] });
    let runs = 0;
    const stop = $effect.root(() => {
      const ids = useDataViewsValue(() => source.channel, {
        select: (value) => value.ids,
        isEqual: (a, b) => a.join() === b.join(),
      });
      $effect(() => {
        ids.current;
        runs += 1;
      });
    });
    flushSync();
    source.set({ ids: ["a"] });
    flushSync();
    expect(runs).toBe(1);
    source.set({ ids: ["b"] });
    flushSync();
    expect(runs).toBe(2);
    stop();
  });

  it("follows another channel when the accessor answers another", async () => {
    const first = createCounted("first");
    const second = createCounted("second");
    let chosen = $state.raw(first);
    const seen: string[] = [];
    const stop = $effect.root(() => {
      const value = useDataViewsValue(() => chosen.channel);
      $effect(() => {
        seen.push(value.current);
      });
    });
    flushSync();
    chosen = second;
    flushSync();
    second.set("second, moved");
    flushSync();
    await microtasks();
    expect(seen).toEqual(["first", "second", "second, moved"]);
    expect(first.live).toBe(0);
    stop();
  });

  it("answers now in an event handler, whether or not anything renders it", () => {
    const source = createCounted(1);
    let value: { readonly current: number } = { current: 0 };
    const stop = $effect.root(() => {
      value = useDataViewsValue(() => source.channel);
    });
    expect(value.current).toBe(1);
    source.set(2);
    expect(value.current).toBe(2);
    source.set(3);
    expect(value.current).toBe(3);
    stop();
  });

  it("is ahead of a copy kept by an effect, which is a flush late", () => {
    const source = createCounted(1);
    let derived: { readonly current: number } = { current: 0 };
    let copied = $state.raw(source.channel.get());
    const stop = $effect.root(() => {
      derived = useDataViewsValue(() => source.channel);
      $effect(() => {
        copied = source.channel.get();
        return source.channel.subscribe(() => {
          copied = source.channel.get();
        });
      });
    });
    // Published after the markup is built and before effects have run.
    source.set(2);
    expect([derived.current, copied]).toEqual([2, 1]);
    flushSync();
    expect(copied).toBe(2);
    stop();
  });
});
