// @vitest-environment jsdom
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";
import { adoptEdit } from "../../lib/reactivity/index.js";

describe("an early edit is told once", () => {
  it("keeps the control attached as what the telling of an early edit read changes", () => {
    let standing = $state("");
    const told: string[] = [];
    let attached = 0;
    const edit = adoptEdit<string, HTMLInputElement>(
      () => standing,
      (_, value) => {
        told.push(`${value} over '${standing}'`);
      },
    );
    edit.set("alder");
    const stop = $effect.root(() => {
      $effect(() => {
        attached += 1;
        return edit.attach(document.createElement("input"));
      });
    });
    flushSync();

    standing = "birch";
    flushSync();

    expect(told).toEqual(["alder over ''"]);
    expect(attached).toBe(1);
    stop();
  });
});
