import { describe, expect, it } from "vitest";
import serveFixture from "./serveFixture.js";

describe("serveFixture", () => {
  let served: HTMLElement | undefined;

  it("places the fixture's server markup in a new container in the document", async () => {
    served = await serveFixture("HydrationPhone");
    expect(served.isConnected).toBe(true);
    expect(served.querySelectorAll('input[name$="-national"]')).toHaveLength(2);
    expect(served.querySelector("output")?.textContent).toBe(
      JSON.stringify({ country: "+15551234", number: "+15551234" }),
    );
  });

  it("removes the container once the test that served it finishes", () => {
    expect(served?.isConnected).toBe(false);
  });
});
