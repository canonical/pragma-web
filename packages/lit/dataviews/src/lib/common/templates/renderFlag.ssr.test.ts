import { render } from "@lit-labs/ssr";
import { collectResultSync } from "@lit-labs/ssr/lib/render-result.js";
import { html } from "lit";
import { describe, expect, it } from "vitest";
import renderFlag from "./renderFlag.js";

const draw = (on: boolean): string =>
  collectResultSync(
    render(html`<input type="checkbox" .checked=${renderFlag(on)} />`),
  );

describe("renderFlag on a server", () => {
  it("writes the attribute of a property that is set, and none of one that is not", () => {
    expect(draw(true)).toContain("checked");
    expect(draw(false)).not.toContain("checked");
  });
});
