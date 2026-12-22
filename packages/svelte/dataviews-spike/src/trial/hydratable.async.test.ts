import { render } from "svelte/server";
import { expect, it } from "vitest";
import Hydratable from "./Hydratable.fixtures.svelte";
import readMachines from "./readMachines.js";

it("carries the page in an inline script, about once its JSON", async () => {
  const loaded = readMachines("page=1&size=50");
  const { head } = await render(Hydratable, {
    props: { loaded: loaded as never },
    csp: { nonce: "abc" },
  });
  const json = JSON.stringify(loaded).length;
  console.log({ head: head.length, json, script: head.slice(0, 160) });
  expect(head).toContain('nonce="abc"');
  expect(head.length).toBeGreaterThan(json * 0.8);
});
