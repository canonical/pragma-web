<script lang="ts">
  import { createForm } from "@tanstack/svelte-form";
  import { untrack } from "svelte";
  import { z } from "zod";
  import { Field, Form } from "../lib/pattern/index.js";
  import createBinding from "../lib/utils/owner/createBinding.js";

  // A TanStack Form instance, adapted into a form owner with `createBinding`.
  // `direct` prints a value read straight from the TanStack adapter, to show
  // whether its state is reactive under runes on its own.
  type Values = { email: string; newsletter: boolean; topic?: string };
  let {
    expose = () => {},
  }: { expose?: (form: ReturnType<typeof createTanStackForm>) => void } =
    $props();

  // The fields both schemas accept as they are; `topic` is dropped while hidden.
  const rest = { newsletter: z.boolean(), topic: z.string().optional() };

  function createTanStackForm() {
    return createForm(() => ({
      defaultValues: {
        email: "ada@example.com",
        newsletter: false,
        topic: "",
      } as Values,
      // Standard Schemas, whose errors are issue objects rather than strings.
      validators: {
        onChange: z.object({
          ...rest,
          email: z.string().includes("@", "Enter a valid email address"),
        }),
        onBlur: z.object({
          ...rest,
          email: z.string().max(20, "Use at most 20 characters"),
        }),
      },
    }));
  }

  const form = createTanStackForm();
  untrack(() => expose(form));

  // Read straight from TanStack: a derived recomputes only when a reactive
  // source it read changes.
  const direct = $derived(form.state.values.email);

  const owner = createBinding<Values>({
    getValues: () => form.state.values,
    setValue: (name, value) => form.setFieldValue(name, value as never),
    subscribe: (notify) => form.store.subscribe(notify).unsubscribe,
    getError: (name) => {
      const error = form.getFieldMeta(name)?.errors.at(0);
      // A schema reports an issue object; a validator function, a string.
      return typeof error === "string" ? error : error?.message;
    },
    blur: (name) => {
      form.setFieldMeta(name, (meta) => ({ ...meta, isBlurred: true }));
      void form.validateField(name, "blur");
    },
  });
</script>

<Form {owner} onsubmit={(event) => event.preventDefault()}>
  <Field inputType="email" name="email" label="Email" />
  <Field inputType="checkbox" name="newsletter" label="Newsletter" />
  <Field
    inputType="text"
    name="topic"
    label="Topic"
    isOptional
    condition={(values) => values.newsletter === true}
  />
</Form>
<output data-testid="direct">{direct}</output>
<output data-testid="owned">{owner.values.email}</output>
