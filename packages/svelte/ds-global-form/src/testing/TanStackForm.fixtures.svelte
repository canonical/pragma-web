<script lang="ts">
  import { createForm } from "@tanstack/svelte-form";
  import { untrack } from "svelte";
  import { z } from "zod";
  import { Field, Form } from "../lib/pattern/index.js";
  import bindTanStackForm from "../lib/utils/owner/bindTanStackForm.js";

  // A TanStack Form instance, made a form owner with `bindTanStackForm`. `direct`
  // prints a value read straight from the TanStack adapter, to show whether
  // its state is reactive under runes on its own.
  type Values = {
    email: string;
    newsletter: boolean;
    topic?: string;
    address: { city: string };
  };
  let {
    expose = () => {},
    onSubmit = () => {},
  }: {
    expose?: (form: ReturnType<typeof createTanStackForm>) => void;
    onSubmit?: (values: Values) => void;
  } = $props();

  // The fields both schemas accept as they are; `topic` is dropped while hidden.
  const rest = { newsletter: z.boolean(), topic: z.string().optional() };

  function createTanStackForm() {
    return createForm(() => ({
      defaultValues: {
        email: "ada@example.com",
        newsletter: false,
        topic: "",
        address: { city: "Rye" },
      } as Values,
      // Standard Schemas, whose errors are issue objects rather than strings.
      validators: {
        onChange: z.object({
          ...rest,
          email: z.string().includes("@", "Enter a valid email address"),
          address: z.object({ city: z.string().min(1, "City is required") }),
        }),
        onBlur: z.object({
          ...rest,
          email: z.string().max(20, "Use at most 20 characters"),
          address: z.object({ city: z.string() }),
        }),
      },
      onSubmit: ({ value }) => onSubmit(value),
    }));
  }

  const form = createTanStackForm();
  untrack(() => expose(form));

  // Read straight from TanStack: a derived recomputes only when a reactive
  // source it read changes.
  const direct = $derived(form.state.values.email);

  const owner = bindTanStackForm(form);
</script>

<Form {owner}>
  <Field inputType="email" name="email" label="Email" />
  <Field inputType="text" name="address.city" label="City" />
  <Field inputType="checkbox" name="newsletter" label="Newsletter" />
  <Field
    inputType="text"
    name="topic"
    label="Topic"
    isOptional
    condition={(values) => values.newsletter === true}
  />
  <button type="submit">Send</button>
</Form>
<output data-testid="direct">{direct}</output>
<output data-testid="owned">{owner.values.email}</output>
