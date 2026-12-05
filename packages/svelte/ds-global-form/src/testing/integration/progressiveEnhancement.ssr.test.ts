import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import ActionForm from "../ActionForm.fixtures.svelte";
import createEnhance from "../createEnhance.js";
import OwnedActionForm from "../OwnedActionForm.fixtures.svelte";

const answer = {
  values: { name: "Ada", email: "ada" },
  errors: { email: "Enter a valid email" },
};

describe("A form posted to an action, rendered on the server", () => {
  it("redisplays the action's values and errors without an owner", () => {
    const { container } = render(ActionForm, { props: { form: answer } });
    expect(
      container.querySelector<HTMLInputElement>("[name=name]")?.value,
    ).toBe("Ada");
    expect(container.textContent).toContain("Enter a valid email");
    expect(container.querySelector("form")?.getAttribute("method")).toBe(
      "POST",
    );
  });

  it("redisplays them from an owner seeded with the answer", () => {
    const { enhance } = createEnhance(() => ({ type: "success", status: 200 }));
    const { container } = render(OwnedActionForm, {
      props: { form: answer, enhance },
    });
    expect(
      container.querySelector<HTMLInputElement>("[name=name]")?.value,
    ).toBe("Ada");
    expect(
      container.querySelector<HTMLInputElement>("[name=email]")?.value,
    ).toBe("ada");
    expect(
      container.querySelector("[name=email]")?.getAttribute("aria-invalid"),
    ).toBe("true");
    expect(container.textContent).toContain("Enter a valid email");
  });
});
