import { render } from "@canonical/svelte-ssr-test";
import { describe, expect, it } from "vitest";
import {
  createRemoteForm,
  RemoteDefaults,
  RemoteFields,
  type RemoteFieldsInput,
} from "../../../testing/index.js";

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

// Finds a control by its posted name on both SvelteKit 2 (`n:number`) and
// SvelteKit 3 (`n:number/<form_id>`).
const findByPostedName = (
  container: ParentNode,
  expected: string,
  extra = "",
) =>
  Array.from(container.querySelectorAll(`[name]${extra}`)).find((element) => {
    const name = element.getAttribute("name") ?? "";
    return name === expected || name.startsWith(`${expected}/`);
  }) ?? null;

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
    const control = findByPostedName(renderFields(), name);
    expect(control).not.toBeNull();
  });

  it("renders the remote form's values", () => {
    const container = renderFields();
    expect(findByPostedName(container, "n:number")?.getAttribute("value")).toBe(
      "42",
    );
    expect(findByPostedName(container, "n:hidden")?.getAttribute("value")).toBe(
      "7",
    );
    expect(
      findByPostedName(container, "choices", '[value="b"]')?.hasAttribute(
        "checked",
      ),
    ).toBe(true);
    expect(
      findByPostedName(container, "choicesMany[]", '[value="a"]')?.hasAttribute(
        "checked",
      ),
    ).toBe(true);
  });

  it("renders defaultValue and typed hidden prefixes without fields.set()", () => {
    const form = createRemoteForm<RemoteFieldsInput>({});
    const { container } = render(RemoteDefaults, {
      props: { fields: form.fields },
    });
    expect(findByPostedName(container, "text")?.getAttribute("value")).toBe(
      "Ada",
    );
    expect(findByPostedName(container, "n:number")?.getAttribute("value")).toBe(
      "42",
    );
    expect(findByPostedName(container, "n:hidden")?.getAttribute("value")).toBe(
      "7",
    );
    expect(
      findByPostedName(container, "b:checkbox")?.hasAttribute("checked"),
    ).toBe(true);
    expect(
      findByPostedName(container, "b:switch")?.hasAttribute("checked"),
    ).toBe(true);
    expect(
      findByPostedName(container, "choices", '[value="b"]')?.hasAttribute(
        "checked",
      ),
    ).toBe(true);
    expect(
      findByPostedName(container, "choicesMany[]", '[value="a"]')?.hasAttribute(
        "checked",
      ),
    ).toBe(true);
  });
});
