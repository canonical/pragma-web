import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import {
  createRemoteForm,
  RemoteDefaults,
  type RemoteFieldsInput,
} from "../../../testing/index.js";
import bindRemoteField from "./bindRemoteField.js";

type Input = {
  name?: string;
  age?: number;
  agree?: boolean;
  tags?: string[];
  avatar?: File;
  photos?: File[];
  id?: number;
};

// Matches a posted name on both SvelteKit 2 (`n:age`) and SvelteKit 3 (`n:age/<form_id>`).
const expectPostedName = (actual: string, expected: string) => {
  const escaped = expected.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  expect(actual).toMatch(new RegExp(`^${escaped}(?:/.+)?$`));
};

// The form's fields are SvelteKit's own field proxy, so the names and values
// below are the ones a remote form gives.
describe("bindRemoteField", () => {
  it("reads the value, the posted name and the first issue", () => {
    const form = createRemoteForm<Input>({ age: 36 });
    const binding = bindRemoteField(form.fields.age, "number");
    expect(binding.inputType).toBe("number");
    expectPostedName(binding.name, "n:age");
    expect(binding.value).toBe(36);
    expect(binding.error).toBeUndefined();
    form.setIssues([
      { message: "Too young", path: ["age"] },
      { message: "Too odd", path: ["age"] },
    ]);
    expect(binding.error).toBe("Too young");
  });

  it("writes the remote form's value", () => {
    const form = createRemoteForm<Input>({});
    const binding = bindRemoteField(form.fields.agree, "switch");
    binding.value = true;
    expect(form.fields.agree.value()).toBe(true);
    expectPostedName(binding.name, "b:agree");
  });

  it("binds a single file as a list of one", () => {
    const form = createRemoteForm<Input>({});
    const binding = bindRemoteField(form.fields.avatar, "file");
    expect(binding.value).toBeUndefined();
    const file = new File(["a"], "a.txt");
    binding.value = [file];
    expect(form.fields.avatar.value()).toBe(file);
    expect(binding.value).toEqual([file]);
    binding.value = undefined;
    expect(form.fields.avatar.value()).toBeUndefined();
  });

  it("sets the multiple prop of a kind holding an array", () => {
    const form = createRemoteForm<Input>({ tags: ["a"] });
    const select = bindRemoteField(form.fields.tags, "select", {
      multiple: true,
    });
    expect(select.multiple).toBe(true);
    expectPostedName(select.name, "tags[]");
    expect(select.value).toEqual(["a"]);
    const choices = bindRemoteField(form.fields.tags, "choices", {
      multiple: true,
    });
    expect(choices.isMultiple).toBe(true);
    expect({ ...choices }).toMatchObject({ isMultiple: true });
    const files = bindRemoteField(form.fields.photos, "file", {
      multiple: true,
    });
    expect(files.multiple).toBe(true);
    expectPostedName(files.name, "photos[]");
  });

  it("takes a custom field's SvelteKit type", () => {
    const form = createRemoteForm<Input>({ tags: [] });
    expectPostedName(
      bindRemoteField(form.fields.age, "custom", { type: "range" }).name,
      "n:age",
    );
    const tags = bindRemoteField(form.fields.tags, "custom", {
      type: "checkbox",
      multiple: true,
    });
    expectPostedName(tags.name, "tags[]");
    expect("multiple" in tags).toBe(false);
  });

  it("prefixes a hidden field by its value's type", () => {
    const form = createRemoteForm<Input>({ id: 7 });
    expectPostedName(bindRemoteField(form.fields.id, "hidden").name, "n:id");
    expectPostedName(bindRemoteField(form.fields.name, "hidden").name, "name");
  });

  it("prefixes a hidden field from defaultValue without calling set() first", () => {
    const form = createRemoteForm<Input>({});
    const numeric = bindRemoteField(form.fields.id, "hidden", {
      defaultValue: 0,
    });
    expectPostedName(numeric.name, "n:id");
    expect(numeric.value).toBe(0);
    expect("defaultValue" in numeric).toBe(false);

    const flag = bindRemoteField(form.fields.agree, "custom", {
      type: "hidden",
      defaultValue: false,
    });
    expectPostedName(flag.name, "b:agree");
    expect(flag.value).toBe(false);
  });

  it("exposes defaultValue and falls back to it while the remote field is unset", () => {
    const form = createRemoteForm<Input>({});
    const name = bindRemoteField(form.fields.name, "text", {
      defaultValue: "Ada",
    });
    expect(name.defaultValue).toBe("Ada");
    expect(name.value).toBe("Ada");
    name.value = "";
    expect(name.value).toBe("");
    name.value = undefined;
    expect(name.value).toBe("Ada");

    const age = bindRemoteField(form.fields.age, "number", {
      defaultValue: 36,
    });
    expect(age.defaultValue).toBe(36);
    expect(age.value).toBe(36);
    age.value = 0;
    expect(age.value).toBe(0);
  });

  it("exposes defaultChecked for checkbox and switch fields", () => {
    const form = createRemoteForm<Input>({});
    const checkbox = bindRemoteField(form.fields.agree, "checkbox", {
      defaultValue: true,
    });
    expectPostedName(checkbox.name, "b:agree");
    expect(checkbox.defaultChecked).toBe(true);
    expect(checkbox.value).toBe(true);
    checkbox.value = false;
    expect(checkbox.value).toBe(false);

    const toggle = bindRemoteField(form.fields.agree, "switch", {
      defaultValue: false,
    });
    expect(toggle.defaultChecked).toBe(false);
  });

  it("omits native defaultValue on composite fields while keeping the fallback value", () => {
    const form = createRemoteForm<Input>({});
    const rating = bindRemoteField(form.fields.age, "rating", {
      defaultValue: 4,
    });
    expect(rating.value).toBe(4);
    expect("defaultValue" in rating).toBe(false);

    const color = bindRemoteField(form.fields.name, "color", {
      defaultValue: "#e95420",
    });
    expect(color.value).toBe("#e95420");
    expect("defaultValue" in color).toBe(false);

    const select = bindRemoteField(form.fields.tags, "select", {
      multiple: true,
      defaultValue: ["a"],
    });
    expect(select.value).toEqual(["a"]);
    expect("defaultValue" in select).toBe(false);
  });

  it("restores defaultValue and defaultChecked on native HTML form reset", async () => {
    const form = createRemoteForm<RemoteFieldsInput>({});
    const page = await render(RemoteDefaults, { fields: form.fields });
    const text = page.getByLabelText("Text").element() as HTMLInputElement;
    const number = page.getByLabelText("Number").element() as HTMLInputElement;
    const textarea = page
      .getByLabelText("Textarea")
      .element() as HTMLTextAreaElement;
    const checkbox = page
      .getByLabelText("Checkbox")
      .element() as HTMLInputElement;
    const toggle = page.getByLabelText("Switch").element() as HTMLInputElement;

    expect(text.value).toBe("Ada");
    expect(text.defaultValue).toBe("Ada");
    expect(number.value).toBe("42");
    expect(number.defaultValue).toBe("42");
    expect(textarea.value).toBe("Hello");
    expect(textarea.defaultValue).toBe("Hello");
    expect(checkbox.checked).toBe(true);
    expect(checkbox.defaultChecked).toBe(true);
    expect(toggle.checked).toBe(true);
    expect(toggle.defaultChecked).toBe(true);

    await userEvent.clear(page.getByLabelText("Text"));
    await userEvent.type(page.getByLabelText("Text"), "Grace");
    await userEvent.clear(page.getByLabelText("Number"));
    await userEvent.type(page.getByLabelText("Number"), "99");
    checkbox.click();
    toggle.click();

    await expect.poll(() => text.value).toBe("Grace");
    await expect.poll(() => number.value).toBe("99");
    await expect.poll(() => checkbox.checked).toBe(false);
    await expect.poll(() => toggle.checked).toBe(false);

    (page.container.querySelector("form") as HTMLFormElement).reset();

    expect(text.value).toBe("Ada");
    expect(number.value).toBe("42");
    expect(textarea.value).toBe("Hello");
    expect(checkbox.checked).toBe(true);
    expect(toggle.checked).toBe(true);
  });
});
