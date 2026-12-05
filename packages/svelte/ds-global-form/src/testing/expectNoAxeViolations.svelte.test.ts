import { afterEach, describe, expect, it } from "vitest";
import expectNoAxeViolations from "./expectNoAxeViolations.js";

/** Creates a container holding `markup`. */
function createContainer(markup: string): HTMLElement {
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = markup;
  return container;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("expectNoAxeViolations", () => {
  it("passes on markup that breaks no rule", async () => {
    const container = createContainer(
      '<label for="email">Email</label><input id="email" type="email" />',
    );
    await expectNoAxeViolations(container);
  });

  it("fails naming the broken rule and its target", async () => {
    const container = createContainer('<input id="unlabelled" type="text" />');
    const error = await expectNoAxeViolations(container).then(
      () => undefined,
      (failure: { actual?: unknown }) => failure,
    );
    expect(error?.actual).toContainEqual({
      rule: "label",
      targets: ["#unlabelled"],
    });
  });
});
