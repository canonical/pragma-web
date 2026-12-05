import { afterEach, describe, expect, it } from "vitest";
import readBound from "./readBound.js";

/** Creates a container holding `markup`. */
function createContainer(markup: string): HTMLElement {
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = markup;
  return container;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("readBound", () => {
  it("parses the JSON printed in the bound output", () => {
    const container = createContainer(
      '<output data-testid="bound">{"email":"ada@example.com"}</output>',
    );
    expect(readBound(container)).toEqual({ email: "ada@example.com" });
  });

  it("reads null when the container has no bound output", () => {
    expect(readBound(createContainer("<p>No value</p>"))).toBeNull();
  });
});
