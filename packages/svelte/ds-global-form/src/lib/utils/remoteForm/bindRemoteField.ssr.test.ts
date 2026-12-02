import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import createRemoteForm from "../../../testing/createRemoteForm.svelte.js";
import RemoteFields, {
  type RemoteFieldsInput,
} from "../../../testing/RemoteFields.fixtures.svelte";

const renderFields = () => {
  const form = createRemoteForm<RemoteFieldsInput>({
    hidden: 7,
    number: 42,
    choices: "b",
    choicesMany: ["a"],
    combobox: "a",
    comboboxMany: ["a"],
  });
  return render(RemoteFields, { props: { fields: form.fields } }).container;
};

// One row per `Field` kind: the name each control posts, which SvelteKit
// decodes into the field's value type.
describe("bindRemoteField (SSR)", () => {
  it.each([
    ["text", "text"],
    ["email", "email"],
    ["tel", "tel"],
    ["url", "url"],
    ["password", "password"],
    ["number", "n:number"],
    ["checkbox", "b:checkbox"],
    ["switch", "b:switch"],
    ["hidden", "n:hidden"],
    ["range", "n:range"],
    ["rating", "n:rating"],
    ["select", "select"],
    ["select multiple", "selectMany[]"],
    ["combobox", "combobox"],
    ["combobox multiple", "comboboxMany[]"],
    ["choices", "choices"],
    ["choices multiple", "choicesMany[]"],
    ["rich-choices", "richChoices"],
    ["rich-choices multiple", "richChoicesMany[]"],
    ["textarea", "textarea"],
    ["date", "date"],
    ["time", "time"],
    ["datetime", "datetime"],
    ["file", "file"],
    ["file multiple", "files[]"],
    ["color", "color"],
    ["phone", "phone"],
    ["custom", "n:custom"],
  ])("posts a %s field as %s", (_kind, name) => {
    const control = renderFields().querySelector(`[name="${name}"]`);
    expect(control).not.toBeNull();
  });

  it("renders the remote form's values", () => {
    const container = renderFields();
    expect(
      container.querySelector('[name="n:number"]')?.getAttribute("value"),
    ).toBe("42");
    expect(
      container.querySelector('[name="n:hidden"]')?.getAttribute("value"),
    ).toBe("7");
    expect(
      container
        .querySelector('[name="choices"][value="b"]')
        ?.hasAttribute("checked"),
    ).toBe(true);
    expect(
      container
        .querySelector('[name="choicesMany[]"][value="a"]')
        ?.hasAttribute("checked"),
    ).toBe(true);
  });
});
