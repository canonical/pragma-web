import { describe, expect, it } from "vitest";
import createRemoteForm from "../../../testing/createRemoteForm.svelte.js";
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

// The form's fields are SvelteKit's own field proxy, so the names and values
// below are the ones a remote form gives.
describe("bindRemoteField", () => {
  it("reads the value, the posted name and the first issue", () => {
    const form = createRemoteForm<Input>({ age: 36 });
    const binding = bindRemoteField(form.fields.age, "number");
    expect(binding.inputType).toBe("number");
    expect(binding.name).toBe("n:age");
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
    expect(binding.name).toBe("b:agree");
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
    expect(select.name).toBe("tags[]");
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
    expect(files.name).toBe("photos[]");
  });

  it("takes a custom field's SvelteKit type", () => {
    const form = createRemoteForm<Input>({ tags: [] });
    expect(
      bindRemoteField(form.fields.age, "custom", { type: "range" }).name,
    ).toBe("n:age");
    const tags = bindRemoteField(form.fields.tags, "custom", {
      type: "checkbox",
      multiple: true,
    });
    expect(tags.name).toBe("tags[]");
    expect("multiple" in tags).toBe(false);
  });

  it("prefixes a hidden field by its value's type", () => {
    const form = createRemoteForm<Input>({ id: 7 });
    expect(bindRemoteField(form.fields.id, "hidden").name).toBe("n:id");
    expect(bindRemoteField(form.fields.name, "hidden").name).toBe("name");
  });

  it("rejects an inputType that does not post the value's type", () => {
    const form = createRemoteForm<Input>({});
    // @ts-expect-error a number does not post as text
    bindRemoteField(form.fields.age, "text");
    // @ts-expect-error a boolean does not post as a select
    bindRemoteField(form.fields.agree, "select");
    // @ts-expect-error not a Field inputType
    bindRemoteField(form.fields.name, "search");
    // @ts-expect-error an array needs `multiple`
    bindRemoteField(form.fields.tags, "select");
    // @ts-expect-error a single value takes no options
    bindRemoteField(form.fields.name, "select", { multiple: true });
    // @ts-expect-error a custom field names its SvelteKit type
    bindRemoteField(form.fields.age, "custom");
    // @ts-expect-error a checkbox holds no array in `Field`
    bindRemoteField(form.fields.tags, "checkbox", { multiple: true });
    expect.assertions(0);
  });
});
