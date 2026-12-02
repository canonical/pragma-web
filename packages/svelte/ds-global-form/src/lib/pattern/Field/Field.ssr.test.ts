import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import { Field } from "./index.js";

// Without an owner, a nested name is a plain control name: the browser posts
// it as given, for a server (such as a SvelteKit action) to decode.
describe("Field (SSR)", () => {
  it.each(["address.city", "contacts.0.email", "contacts[0].email"])(
    "posts the nested name %s as given",
    (name) => {
      const { container } = render(Field, {
        props: { name, inputType: "text", label: "Name", value: "Ada" },
      });
      const input = container.querySelector("input");
      expect(input?.getAttribute("name")).toBe(name);
      expect(input?.getAttribute("value")).toBe("Ada");
    },
  );

  it("posts a checkbox's controlValue under its shared name", () => {
    const { container } = render(Field, {
      props: {
        name: "toppings",
        inputType: "checkbox",
        controlLabel: "Cheese",
        controlValue: "cheese",
        value: true,
      },
    });
    const input = container.querySelector("input");
    expect(input?.getAttribute("name")).toBe("toppings");
    expect(input?.getAttribute("value")).toBe("cheese");
    expect(input?.hasAttribute("checked")).toBe(true);
  });
});
