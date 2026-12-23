# @canonical/svelte-ds-global-form

Svelte 5 form fields for the Pragma design system. The markup, class names and
stylesheets follow `@canonical/react-ds-global-form`; the API is
Svelte's: every value is `$bindable`, and native attributes, handlers and
attachments are spread onto the real control.

```svelte
<script lang="ts">
  import "@canonical/styles";
  import "@canonical/svelte-ds-global-form/index.css";
  import { Field, Form } from "@canonical/svelte-ds-global-form";

  let { form } = $props(); // for example a SvelteKit action result
  let email = $state("");
  let newsletter = $state(false);
</script>

<Form method="POST">
  <Field inputType="email" name="email" label="Email" bind:value={email} error={form?.errors?.email} />
  <Field inputType="checkbox" name="newsletter" label="Send me news" isOptional bind:value={newsletter} />
  <Field
    inputType="text"
    name="company"
    label="Company"
    isOptional
    condition={() => email.endsWith("@example.com")}
  />
  <button type="submit">Send</button>
</Form>
```

## Styles

Import the global Pragma styles once, then either every form stylesheet:

```css
@import url("@canonical/styles");
@import url("@canonical/svelte-ds-global-form/index.css");
```

or nothing more: each component imports its own stylesheet, so a bundler that
handles CSS imports (Vite, SvelteKit) loads only the styles of the components
you use. The package marks `**/*.css` as side effects so they are not
tree-shaken.

## Fields

- `Field` routes on `inputType` (`text`, `email`, `tel`, `url`, `password`,
  `number`, `textarea`, `select`, `combobox`, `checkbox`, `switch`, `choices`,
  `rich-choices`, `range`, `date`, `time`, `datetime`, `file`, `phone`,
  `hidden`, and `custom`). Every built-in `*Field` component
  (`TextField`, `TextareaField`, `SelectField`, `CheckboxField`, `SwitchField`,
  `ChoicesField`, `RichChoicesField`, `ComboboxField`, `NumberField`,
  `PasswordField`, `RangeField`, `DateField`, `TimeField`, `DateTimeField`,
  `FileUploadField`, `PhoneField`, `HiddenField`) is also exported directly from
  the package root so pages can import only the fields they use; direct `*Field`
  components connect to an enclosing `Form`'s `owner` the same way `Field` does.
- Field chrome subcomponents are exported tree-shakeably as `FieldLabel`,
  `FieldDescription` and `FieldError` (and attached on `Field` as `Field.Label`,
  `Field.Description` and `Field.Error`).
- `value` is bindable and its type follows `inputType`: a string for text-like
  inputs, a number (or `null` while empty) for `number` and `range`, a boolean
  for `checkbox` and `switch`, a `string[]` for multiple `select` and
  `choices`, `File[]` for `file`. An unbound value is local state, so a plain
  HTML form works unchanged and server rendering shows the value.
- Fields are required unless `isOptional`. Pass a validation message with
  `error`.
- `condition: (values) => boolean` decides whether a field is shown. Inside a
  `Form` with an owner it receives the owner's values; otherwise it closes over
  your own state (it receives `{}`). A hidden field is not rendered, so it is
  not submitted; when a shown field becomes hidden, its value becomes
  `undefined` (in the owner, or in your binding), as in React.
- `inputType: "custom"` renders `component` with no field chrome, as React's
  `CustomComponent`: it receives every prop but `inputType` and `component`
  (`CustomControlProps<Value>` plus any extra props), binds `value`, and
  renders its own label, description and error.
- `Form` renders `form.ds.form.subgrid` and passes native attributes through.
  Use SvelteKit's `enhance` as an attachment:
  `<Form {@attach fromAction(enhance)}>` (`fromAction` from `svelte/attachments`).

## Form owners

Without an `owner`, `Form` is native: fields hold their own values and the
browser posts them, so it works with SvelteKit actions and without JavaScript.
Give `Form` an `owner` and every `Field` inside reads and writes its value,
error and blur through it by `name`, and the owner sees each submit first. An
explicit `bind:value` (when defined) or `error` on a field wins. A field shows
every error the owner returns; when errors appear is the owner's business.

`createFormState()` is the package's owner, opted into per form. It holds
values, errors and touched fields in `$state`, with react-hook-form's options:

```svelte
<Form
  owner={createFormState({
    defaultValues: { email: "" },
    errors: form?.errors, // messages to show from the start, such as an action's
    validate: (values) => ({ email: values.email ? undefined : "Email is required" }),
    mode: "onSubmit", // or "onChange", "onBlur", "onTouched"
    onSubmit: (values) => save(values), // unset: a valid form posts natively
  })}
>
```

Every mode validates on submit, and after the first submit a field again on
its every change. An invalid submit does not post and focuses the first
invalid control. An owned `Form` disables native browser validation on the
client so the owner's message shows for empty required fields while SSR HTML
keeps native constraints without JavaScript; pass `novalidate={false}` to let
the browser validate first. The owner also exposes `errors`, `touched`,
`isSubmitted`, `isSubmitting`, `isValidating` and `reset()`.

The owner sees each submit before the form's other listeners, and a submit it
stops reaches `onsubmit` but none of them, so `<Form method="POST" owner={…}
{@attach fromAction(enhance)}>` posts only a valid form. Seed such an owner from the
action's answer (`defaultValues: form?.values`, `errors: form?.errors`) so it
renders the answer on the server; the Progressive Enhancement guide in the
package's Storybook walks through the pattern and `enhance`'s reset.

Any object meeting the contract is an owner:

```ts
type FormOwner<Values> = {
  readonly values: Values; // must be reactive under runes, as `$state` is
  getValue?(name): unknown; // unset: fields read the path in `values`
  setValue(name, value): void; // `undefined` drops the value
  getError?(name): string | undefined;
  blur?(name): void;
  submit?(event: SubmitEvent): void; // may call event.preventDefault()
};
```

- `bindTanStackForm(form)` makes a TanStack Form instance an owner:
  `<Form owner={bindTanStackForm(form)}>`. It reads values (nested ones too) with
  TanStack's own path read, shows a schema issue's `message`, runs the `onBlur`
  validators when a field is left, submits through `handleSubmit`, and resets
  the form. `@tanstack/svelte-form` is an optional peer dependency.
- `createBinding(source)` adapts any other store that is not reactive under
  runes (`getValues`, `setValue`, `subscribe`, plus the optional methods
  above) into an owner; `bindTanStackForm` is built on it.
- `createValidatedBinding(owner, checks)` adds latest-only asynchronous checks
  per field to an owner that can `reset`. A field keeps its previous message
  while its check runs and when the check fails; a submit is stopped while a
  check's message shows; `validate()` waits for every check.
- `runLatest(work)` runs asynchronous work so only its latest run counts.
- Outside a `Form` with an owner, bind a field yourself:
  `bind:value={() => owner.values.email, (v) => owner.setValue("email", v)}`
  and spread `{...bindField(owner, "email")}` for `error` and `onblur`.

### Nested names

A name reaches into nested values, as react-hook-form's names do:
`address.city` or `contacts.0.email`, and SvelteKit's `contacts[0].email`.
`createFormState` writes the value at its path, creating the objects along it
(an array where the next segment is an index), and keys `errors` and `touched`
by the path joined with `.`, the keys `createSchemaValidator` gives its messages.
`getPath(values, name)` and `setPath(values, name, value)` read and write a
path in either form. `Path<Values>` and `PathValue<Values, Path>` type the
names and values of the owner methods, `bindField` and `bindFieldArray`;
`Field`'s `name` stays a string. A `condition` receives the nested values, and
a field that hides writes `undefined` at its path. Without an owner, a nested
name is posted as given, for the server to decode.

### Field arrays

`bindFieldArray(owner, name)` binds a list of repeated fields to the array at
`name`, as react-hook-form's `useFieldArray`. Its `items` carry a `key` that
stays with each item across `move` and `remove`; `append`, `remove`, `move` and
`replace` write the whole array through `owner.setValue`, so the owner's
validation mode applies, and `createFormState` moves the messages showing
inside the array with their items:

```svelte
<script lang="ts">
  const owner = createFormState({ defaultValues: { contacts: [{ email: "" }] } });
  const contacts = bindFieldArray(owner, "contacts");
</script>

<Form {owner}>
  {#each contacts.items as item, index (item.key)}
    <Field inputType="email" name={`contacts.${index}.email`} label="Email" />
    <Button type="button" onclick={() => contacts.remove(index)}>Remove</Button>
  {/each}
  <Button type="button" onclick={() => contacts.append({ email: "" })}>Add</Button>
</Form>
```

Without an owner, a plain `{#each}` over your own `$state` array works too.

### Checkbox and radio groups

Checkboxes that share a `name` and give a `controlValue` hold an array of the
checked ones' values in the owner, as react-hook-form's checkboxes do:
`<Field inputType="checkbox" name="toppings" controlValue="ham" controlLabel="Ham" />`.
Without an owner, bind `group` on `CheckboxField` or `CheckboxInput` (an array)
or `RadioInput` (a string, empty when nothing is selected), as Svelte's
`bind:group` does for inputs in one component. `bind:group` takes no function
binding; bind an accessor to reach an owner:

```svelte
<script lang="ts">
  const plan = {
    get value() { return owner.values.plan; },
    set value(next) { owner.setValue("plan", next); },
  };
</script>

<RadioInput name="plan" value="pro" bind:group={plan.value} />
```

`ChoicesField` keeps binding its `value` for a group rendered from `options`.

### Schema validation (optional)

To check the whole form against one schema instead of writing `validate` by
hand, use `createSchemaValidator(schema)`. It accepts any
[Standard Schema](https://standardschema.dev): Zod 3.24 or later, Valibot or
ArkType. This package does not include a schema library, so add one:

```bash
bun add zod
```

```ts
import { createFormState, createSchemaValidator } from "@canonical/svelte-ds-global-form";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Enter a valid email"),
});

const owner = createFormState({
  validate: createSchemaValidator(schema),
  defaultValues: { name: "", email: "" },
});
// <Form {owner} …> — no per-field checks needed
```

The values are typed from the schema. Messages are keyed by the issue's path
joined with `.` (`address.city`), and the first message for a path wins.
`validate` and `createSchemaValidator` may return a promise (for example a Zod
schema with an `async` refinement): `isValidating` is `true` while it runs,
only the latest validation counts, `reset()` cancels it, and a submit pauses
until validation settles, replaying with the same submitter (or calling
`onSubmit`) when valid and focusing the first invalid control when invalid; use
`createValidatedBinding` for per-field abortable asynchronous checks. The same
schema validates a SvelteKit action through `schema.safeParse(…)`, and TanStack
Form through its own `validators`.

### SvelteKit remote forms

A SvelteKit [remote form](https://svelte.dev/docs/kit/remote-functions#form)
holds its values, validates them with a Standard Schema on the server, and can
check them in the browser first with `preflight`. Both SvelteKit 2 and
SvelteKit 3 are supported (`@sveltejs/kit` is an optional peer dependency); on
SvelteKit 2, remote functions are experimental and need
`kit.experimental.remoteFunctions` and `compilerOptions.experimental.async` in
`svelte.config.js` (SvelteKit 3 enables them without those flags).

```ts
// data.remote.ts
import { form } from "$app/server";
import { z } from "zod";

export const save = form(
  z.object({ name: z.string().min(1), age: z.number(), agree: z.boolean().optional() }),
  async (data) => { /* … */ },
);
```

For a field whose value is a string, spread SvelteKit's own `.as(type)` and
pass the first issue as `error`:

```svelte
<form {...save}>
  <Field inputType="text" label="Name" {...save.fields.name.as("text")}
    error={save.fields.name.issues()?.at(0)?.message} />
</form>
```

This works for `text`, `email`, `tel`, `url`, `password`, `select`, multiple
`select` and `hidden` (a hidden field takes no `label`). SvelteKit tracks the
value through the form's `input` events, and `set()` shows in the field.

`bindRemoteField(field, inputType)` covers every field kind, and is the way
for the rest:

```svelte
<script lang="ts">
  import { Field, bindRemoteField } from "@canonical/svelte-ds-global-form";
  import { save } from "./data.remote";
</script>

<form {...save}>
  <Field {...bindRemoteField(save.fields.name, "text")} label="Name" />
  <Field {...bindRemoteField(save.fields.age, "number")} label="Age" />
  <Field {...bindRemoteField(save.fields.agree, "checkbox")} controlLabel="I agree" isOptional />
  <Field {...bindRemoteField(save.fields.tags, "choices", { multiple: true })} label="Tags" {options} />
</form>
```

- `name` is the one `.as(type)` gives: `n:age` for a number and `b:agree` for a
  checkbox, so the server decodes the right type, and `tags[]` for an array.
- `value` reads and writes the remote form's value, so every control binds,
  including those that fire no `input` event (a combobox, a dropped file). A
  single file is bound as a list of one.
- `error` is the field's first issue.
- Pass `{ defaultValue }` for an initial and HTML reset value: it is forwarded
  to `.as(type, defaultValue)`, emits `defaultValue` (or `defaultChecked` for
  `checkbox` and `switch`) so `<form>.reset()` restores it, and prefixes a
  `hidden` field (`n:`, `b:`) without calling `fields.set()` first.
- The `inputType` must post the field's value type: a number field takes
  `number`, `range` or `hidden`, and TypeScript rejects `text`. A kind that
  holds several values (`select`, `choices`, `rich-choices`, `combobox`,
  `file`) takes `{ multiple: true }` when the value is an array, and the
  binding sets the field's `multiple` or `isMultiple`. A `custom` field names
  its SvelteKit type: `{ type: "number" }`.

`bindRemoteForm(form)` makes the remote form a `Form`'s owner, so fields bind by
name, nested names and field arrays included:

```svelte
<script lang="ts">
  const owner = bindRemoteForm(save);
</script>

<Form {...save} {owner}>
  <Field inputType="text" name="address.city" label="City" />
  <Field inputType="number" name={save.fields.age.as("number").name} label="Age" />
</Form>
```

It reads the values, writes through each field's `set`, and shows each field's
first issue. It has no `submit`: the remote form submits and validates. A
number or checkbox field still needs SvelteKit's prefixed name to post its
type, and on SvelteKit 3 every owner-bound field should take its `name` from
`.as(type).name` (plain names without SvelteKit's `/<id>` suffix are rejected);
the owner finds the field under either name.

Caveats:

- Prefer `bindRemoteField` or the owner to the native spread when you pass your
  own `error`: the spread's `aria-invalid` follows SvelteKit's issues and
  replaces the field's own.
- The native spread gives a number or date field a string value, which
  TypeScript rejects; use `bindRemoteField`.
- A hidden field's prefix follows its value's type, so set it with `fields.set()` or `{ defaultValue }`.
- SvelteKit resets the form after a successful submit, and shows a field's
  issues once it was changed or the form submitted.
- Without JavaScript the form posts natively and the server validates; the
  issues show when the page renders again.

## Remote validation and options

Middleware that changes the control is a Svelte attachment. `{@attach}` on a
`Field` or field component is forwarded to its control, as native attributes
and handlers are.

`validateRemotely(target, options)` checks the value once the user stops
typing and sets the answer as the control's custom validity, so the browser
blocks the submit and the field shows the message:

```svelte
<Field
  inputType="text"
  name="username"
  label="Username"
  {@attach validateRemotely("/api/validate-username", {
    errorExtractor: async (response) => (await response.json()).error,
  })}
/>
```

- `target` is a REST endpoint (`POST { value }` by default; `method`, `headers`,
  `bodyFormatter`, `errorExtractor`), or your own check:
  `(value, signal) => Promise<string | undefined>`, resolving to a message or
  `undefined` when valid.
- `minLength` (3), `debounceWait` (300 ms) and `timeout` (10000 ms) set when it
  checks and how long it waits. Each change cancels the pending check, so only
  the answer for the latest value counts.
- A check that fails to complete, or times out, keeps the previous message.
  A value shorter than `minLength` clears it. Each attachment clears only the
  message it set.
- A submit of a value not yet answered waits for its check, then submits again
  when the value passed. In a `novalidate` form a rejected value still blocks
  the submit.
- Only string values typed or picked by the user are followed; a value written
  by code is checked on submit. Without JavaScript nothing is checked, so
  validate on the server too.

Options are data. Fetch them in a SvelteKit `load` for server rendering, with
`fetchOptions(url, { fetch, transformData })`, and pass them as `options`. To
fetch them in the browser, and again when the URL changes, use
`createRemoteOptions`:

```svelte
<script>
  const fruits = createRemoteOptions(() => `/api/fruits?season=${season}`);
</script>

<Field inputType="select" name="fruit" label="Fruit" {...fruits.fieldProps} />
```

While loading the field is disabled, `aria-busy` and empty; a failed request
becomes its `error` and leaves it enabled; a new URL clears the options and
error while the new ones load. Spread `fieldProps` before your own props.

## Native validity

A field given no `error` (by you or by the owner) shows its control's native
`validationMessage`, from the control's first `invalid` event: a failed
submit, `checkValidity()`, `reportValidity()` or a `validateRemotely`
rejection. From then on it reads the message again on `input`, `change`,
`focusout` and the `ds:validity` event (`VALIDITY_EVENT`), so a fixed value
clears it. A form reset, or hiding the field, stops it until the next
`invalid`. If you call `setCustomValidity("")` yourself, dispatch
`new Event("ds:validity", { bubbles: true })` on the control afterwards, since
the browser fires no event. A custom `component` renders its own error.

## Without JavaScript

Fields render their values on the server, carry native `name`, `required` and
constraint attributes, and post with the form, so a `Form` without an owner
works with SvelteKit actions and with JavaScript disabled. Pass the action's
messages back as `error`. An owned form renders and posts without JavaScript
too, showing the action's answer when the owner is seeded from it; the owner's
checks, `condition`, `validateRemotely` and `createRemoteOptions` need
JavaScript. Fetch options in `load` to have them on the server.

`file` fields post their files without JavaScript: the named file input mirrors
the bound files, including dropped ones. A plain form needs
`enctype="multipart/form-data"` for the browser to send file contents:
`<Form method="POST" enctype="multipart/form-data">`.

Text typed, options chosen and boxes checked before the page hydrates are kept:
the bound value adopts them. `RadioInput` and `PhoneInput` find their server
markup by `id`, which every field provides; used on their own without an `id`,
they lose edits made before hydration.

## Inputs

The presentational inputs work outside a form, for example in a filter bar:
`TextInput`, `NumberInput`, `PasswordInput`, `TextareaInput`, `SelectInput`,
`ComboboxInput`, `DateInput`, `TimeInput`, `DateTimeInput`, `RangeInput`,
`HiddenInput` and `PhoneInput` bind `value`; `CheckboxInput`, `SwitchInput` and
`RadioInput` bind `checked`, and `CheckboxInput` and `RadioInput` also bind
`group`; `FileUploadInput` binds `files`.

Name a standalone input with `aria-label`, or bring the field chrome with you:
the label, description and error the built-in fields render are exported
tree-shakeably as `FieldLabel`, `FieldDescription` and `FieldError` (and
attached on `Field` as `Field.Label`, `Field.Description` and `Field.Error`),
and work with any input. Wire the label to the input with `for`/`id`, and point
the input's `aria-describedby` at the description:

```svelte
<script lang="ts">
  import { Field, SelectInput } from "@canonical/svelte-ds-global-form";
  // Or import { FieldDescription, FieldError, FieldLabel, SelectInput } for tree-shaking.

  let locale = $state("en");
</script>

<Field.Label for="language" name="language">Language</Field.Label>
<Field.Description id="language-description">
  Shown in the interface.
</Field.Description>
<SelectInput
  id="language"
  required
  aria-describedby="language-description"
  bind:value={locale}
  {options}
/>
```

When the value is rejected, render `Field.Error` (or `FieldError`) with an `id`,
set `aria-invalid="true"` on the input, and point `aria-errormessage` (or
`aria-describedby`) at that `id`. `Field.Error` carries `role="alert"`, so the
message is announced when it appears.

These pieces are presentational: they hold no spacing of their own. `Form` uses
`--form-field-block-gap` between fields, and the `Field` wrapper uses
`--form-field-label-gap` between a label and its control. A layout built from
the standalone pieces supplies those gaps itself, for example with the same
tokens.

## File upload

`inputType: "file"` (and `FileUploadInput`) binds `File[]`. An `upload`
function makes it live: each valid file is sent as soon as it is chosen, with
an abort signal and a progress callback, and closing a running upload removes
the file. Upload state stays in the input; the bound value is always the
chosen files.

```svelte
<script lang="ts">
  import { Field, type UploadFunction } from "@canonical/svelte-ds-global-form";

  const upload: UploadFunction = async (file, { signal }) => {
    const response = await fetch("/api/files", { method: "POST", body: file, signal });
    if (!response.ok) throw new Error(response.statusText);
  };
</script>

<Field inputType="file" name="attachments" label="Attachments" multiple
  accept=".pdf,image/*" maxSize={10 * 1024 * 1024} maxFiles={5} {upload} />
```

`accept`, `maxSize` and `validateFile` put a warning or an error under a file.
`maxFiles`, a file with an error, and an upload still running or failed make
the field invalid: the message is the file input's custom validity, so the
browser holds the submit back, as for `required`. In a `novalidate` form the
field stops the submit itself. `messages` replaces any text, and
`onuploadstatuschange` reports the running and failed uploads.

## Phone

`PhoneInput` (and `inputType: "phone"`) binds an E.164 string, or a structured
`{ countryCode, number }` with `valueFormat="structured"`. Countries come from
`phoneCountries` in `@canonical/ds-utils`. With a `name`, both controls post
without JavaScript: the number as `<name>` and the country code as
`<name>-country`. On the server, `decodePhone(formData, name)` turns the two
entries into both formats (pass a third `countries` argument for a custom
dataset).
