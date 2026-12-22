import { render } from "svelte/server";
import { expect, it } from "vitest";
import createMachineProvider from "./createMachineProvider.js";
import Late from "./Late.fixtures.svelte";

it("draws content that waited, in the server's one pass", async () => {
  const words = new Promise<string>((resolve) =>
    setTimeout(() => resolve("Stop"), 10),
  );
  const provider = createMachineProvider("size=5");
  const { body } = await render(Late, { props: { provider, words } });
  expect(body).toContain("Stop node-00");
});
