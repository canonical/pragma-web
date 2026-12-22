import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import DirectOwnedForm from "../../../testing/DirectOwnedForm.fixtures.svelte";
import FieldChrome from "../../../testing/FieldChrome.fixtures.svelte";
import { createFormState } from "../../index.js";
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

  it("renders FieldLabel, FieldDescription, FieldError and Field.* chrome on the server", () => {
    const { container } = render(FieldChrome);
    expect(container.querySelectorAll(".ds.field-label")).toHaveLength(2);
    expect(container.querySelectorAll(".ds.field-description")).toHaveLength(2);
    expect(container.querySelectorAll(".ds.field-error")).toHaveLength(2);
  });

  it("renders direct *Field components with their owner's values on the server", () => {
    const owner = createFormState<Record<string, unknown>>({
      defaultValues: {
        email: "ada@example.com",
        secret: "s1",
        toppings: ["cheese"],
      },
      errors: { email: "Taken" },
    });
    const { container } = render(DirectOwnedForm, { props: { owner } });
    expect(
      container.querySelector('input[name="email"]')?.getAttribute("value"),
    ).toBe("ada@example.com");
    expect(
      container.querySelector('input[name="secret"]')?.getAttribute("value"),
    ).toBe("s1");
    expect(
      container
        .querySelector('input[name="toppings"][value="cheese"]')
        ?.hasAttribute("checked"),
    ).toBe(true);
    expect(container.querySelector(".ds.field-error")?.textContent).toBe(
      "Taken",
    );
  });
});
