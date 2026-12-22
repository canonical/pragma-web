// Type-checked by svelte-check, never run: checks that `bindRemoteForm`
// infers field paths and value types strictly from the remote form's fields.
import { createRemoteForm } from "../../../testing/index.js";
import bindRemoteForm from "./bindRemoteForm.js";

type Input = {
  name: string;
  age: number;
  address: { city: string };
  contacts: { email: string }[];
};

const form = createRemoteForm<Input>({
  name: "",
  age: 0,
  address: { city: "" },
  contacts: [],
});

const owner = bindRemoteForm(form);

owner.setValue("name", "Ada");
owner.setValue("age", 36);
owner.setValue("address.city", "Rye");
owner.setValue("contacts.0.email", "a@b.c");

// @ts-expect-error: a number field rejects a string value
owner.setValue("age", "36");

// @ts-expect-error: an unknown path is rejected
owner.setValue("missing", "x");

const voidForm = {
  fields: {
    issues: () => undefined,
    allIssues: () => undefined,
  },
};
// @ts-expect-error: a void-input remote form has no value/set on fields
bindRemoteForm(voidForm);
