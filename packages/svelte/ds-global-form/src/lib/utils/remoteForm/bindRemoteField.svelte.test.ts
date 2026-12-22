import { describe, expect, it } from "vitest";
import { createRemoteForm } from "../../../testing/index.js";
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
});
