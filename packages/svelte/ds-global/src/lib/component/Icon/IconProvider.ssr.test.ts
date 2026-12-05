import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import Harness from "./IconProviderTestHarness.fixtures.svelte";

describe("IconProvider SSR", () => {
  it("stamps each icon once in the server markup", () => {
    const { container } = render(Harness, { props: { users: 3 } });
    expect(
      [...container.querySelectorAll("symbol")].map(({ id }) => id),
    ).toEqual(["ds-icon-user"]);
    expect(
      container.querySelectorAll('use[href="#ds-icon-user"]'),
    ).toHaveLength(4);
  });
});
