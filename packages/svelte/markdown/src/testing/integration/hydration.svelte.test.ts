import { flushSync, hydrate, unmount } from "svelte";
import { beforeAll, describe, expect, it, onTestFinished } from "vitest";
import { userEvent } from "vitest/browser";
import HydrationCounter from "../HydrationCounter.fixtures.svelte";
import serveFixture from "../serveFixture.js";

describe("hydration in a browser", () => {
  // The first server rendering compiles the fixture's whole module graph,
  // which takes seconds: do it outside the test's timeout.
  beforeAll(async () => {
    await (await fetch("/__ssr/HydrationCounter")).text();
  }, 60_000);

  it("keeps the server's elements and makes an interactive tag respond", async () => {
    const container = await serveFixture("HydrationCounter");
    const before = [...container.querySelectorAll("*")];
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button.textContent).toBe("Clicks: 0");

    const app = hydrate(HydrationCounter, {
      target: container,
      recover: false,
    });
    flushSync();
    onTestFinished(() => unmount(app));

    expect([...container.querySelectorAll("*")]).toEqual(before);
    await userEvent.click(button);
    await expect.poll(() => button.textContent).toBe("Clicks: 1");
  });
});
