import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import Cells from "./Cells.fixtures.svelte";
import Children from "./Children.fixtures.svelte";
import createMachineProvider from "./createMachineProvider.js";

const PARAMS = "size=5";

describe("columns on the server", () => {
  it("draws the content given beside a column list", async () => {
    const provider = createMachineProvider(PARAMS);
    const { body } = render(Cells, { props: { provider } });
    expect(body).toContain("<b>Status</b>");
    expect(body).toContain("<i>even</i>");
    expect(body).toContain("Stop node-00");
    expect(body).toContain("RUNNING");
    await expect(body).toMatchFileSnapshot("./Cells.server.html");
  });

  it("draws the columns its children declare", async () => {
    const provider = createMachineProvider(PARAMS);
    const { body } = render(Children, { props: { provider } });
    expect(body.match(/<th /g)).toHaveLength(3);
    expect(body).toContain("<b>Status</b>");
    expect(body).toContain("RUNNING");
    await expect(body).toMatchFileSnapshot("./Children.server.html");
  });
});
