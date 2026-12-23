# @canonical/react-ds-global-form

Form components for the Pragma design system. This package provides a field system built on react-hook-form with two core patterns: a field switch for rendering different input types and middleware composition for extending field behavior.

## Prerequisites

- React 19 or higher

## Installation

```bash
bun add @canonical/react-ds-global-form @canonical/styles
```

Import the design system's styles **first** in your application's entry, before anything that imports a component:

```ts
import "@canonical/styles";
```

Or, from a stylesheet: `@import url("@canonical/styles");`.

Each component brings its own stylesheet when you import it. The package stylesheet (field layout, input chrome, form tokens) is not imported by any component, so import it right after the styles:

```ts
import "@canonical/react-ds-global-form/dist/esm/index.css";
```

Testing with Jest? `@canonical/react-ds-global`'s [Testing with Jest](../ds-global/README.md#testing-with-jest) section covers the ESM transform, the stylesheet stub and the mapper entries that this package needs too.

### How component CSS reaches the page

This package puts CSS on the page two ways. `dist/esm/index.css` — the file the snippet above imports — is the package-level stylesheet: the `--form-*` token block, the field grid, the shared input chrome, and `density.css`, which sizes every control to the context and density cell on the root. Both files come from `@canonical/styles-ds-global-form`, which Svelte's forms share. Each component module then imports its own stylesheet, so importing a component is what puts that component's CSS on the page; a bundler collects those imports into the application's CSS. Nothing here is injected at runtime, and a component you never import ships no CSS.

The consequence is that the order a bundler happens to emit these sheets in is not something you can rely on, which is what the cascade layer below is for.

### Every stylesheet is in `ds.components.global`

Every stylesheet under `src/` — the package entry, `density.css`, the 29 component sheets and the density docs example, 32 in all — is wrapped in one cascade layer:

```css
@layer ds.components.global {
  .ds.field-label {
    /* … */
  }
}
```

`@canonical/styles` declares the order of every layer in one statement, and `ds.components.global` sits near the top of it. Two things follow.

`ds.components.app`, one layer higher, is the application tiers' — `@canonical/react-ds-app-lxd` and its siblings. None of them is wrapped yet (at the time of writing, no stylesheet under `packages/react/ds-app-*` carries a layer at all); wrapping them is being done package by package alongside this one. Today an app tier still beats this package for the opposite reason — it is unlayered, and unlayered beats layered. What the layer guarantees, once those packages land, is that an app tier's rule for a field or an input this package also styles wins by cascade layer rather than by whichever bundle the loader emitted last.

The parent layer `ds.components` sits above both tiers, not between them: a rule written directly into it lands in that layer's implicit final sublayer, which outranks every named sublayer under it. So nothing pragma ships is written directly into `ds.components` — the layout presets in `src/index.css` used to be, in a lone `@layer ds.components` block, and they are in this package's own wrap now like everything else.

An application's own **unlayered** CSS now beats every rule in this package, whatever the selectors on either side, because unlayered author rules outrank every layered one. That is CSS working as designed, and it is the deliberate escape hatch: an application that needs to override a form control writes a plain rule and it wins. An application that does *not* want to win by accident puts its CSS in `@layer app`.

**Rule for contributors:** every stylesheet under `src/` opens with that wrapper. `@keyframes` and the package's own `:root` token defaults go inside it; `@property` and `@font-face` registrations stay above the block. That last one is a convention, not something the cascade forces: measured in Chromium 151, two registrations sharing a name are sorted exactly like style rules — the one in the higher layer wins whatever the source order, and an unlayered one beats a layered one — for `@property`, `@font-face` and `@keyframes` alike. Keeping registrations above the block is what makes them the document-wide authority they read as, and puts them where someone looking up what a name is registered as will find them. An `@import` stays above the block too — an import is only valid before other rules — and it takes a `layer(ds.components.global)` keyword *only* when the sheet it names is not itself wrapped; `src/index.css` imports `density.css` bare, because `density.css` declares the layer itself and the keyword would nest that declaration into `ds.components.global.ds.components.global`, a sublayer that loses to `index.css`'s own rules. Never reach for `!important` to win a fight — an important declaration inverts the layer order and cannot be arbitrated by layers at all. The `@canonical/styles` README's "Cascade layers" section is the reference for the full order and for what is deliberately left unlayered. The one exemption is `.storybook/styles.css`, which is deliberately outside `src/`: it is the Storybook harness rather than part of the package — never published (`files: ["dist"]`), there to pull this package's CSS into the preview page and add one `.rtl` utility — and staying unlayered is what lets it override the preview.

### Components own the box of the natives they render

This package renders more native elements than any other: `<input>` in a dozen types, `<select>`, `<textarea>`, `<label>`, `<legend>`, `<fieldset>`, `<button>`. A component that renders a native element is responsible for that element's box — its margin, its width, its `min-width`, its `box-sizing` — and for `::placeholder` where it renders a text input. Anything a component leaves undeclared is filled in by whatever else the host page loads, and on a page that also runs another framework that is a visible bug rather than a default. Declaring the box is being done as its own change; until it lands, treat "the control looks right on our own page" as a weaker guarantee than it sounds.

Nothing in this package portals: no `createPortal`, no `appendChild`, no `<dialog>`. The two surfaces that escape their container — the combobox popover (`subcomponent/ComboboxPopover/ComboboxPopover.tsx`) and the colour picker's swatch panel (`_work_in_progress/subcomponent/ColorInput/ColorInput.tsx:198`) — use the Popover API, which promotes an element to the top layer for painting but leaves it where it is in the DOM. So they stay inside the `.ds` subtree their caller marks, and the element-level layers `@canonical/styles` scopes to that subtree still reach them.

### Transitions read the motion tokens

Every transition in this package takes its duration from `--motion-duration-fast`, the fast step of the three duration tokens `@canonical/styles` declares, and never from a literal. That is not a tidiness rule. Under `prefers-reduced-motion: reduce` the styles package sets all three duration tokens to `0s`, and that zeroing is the whole of pragma's reduced-motion mechanism: a component's own `transition` declaration keeps its place in the cascade and simply resolves to no time at all. A hard-coded duration is invisible to it and keeps animating for a reader who asked their system not to. This is the code standard `cs:css.properties.values` ("design tokens over raw values") with teeth on it.

**Rule for contributors:** no literal duration in a `transition` or an `animation`; a new one reads a token, and a bare `0s` is the one exception, because it already says "no motion". The tokens themselves live in `@canonical/styles` (`motion.css`); if a control needs a step the three do not offer, the step is added there rather than written into a component. Easings are the exception, and a deliberate one: they are still the literal `ease` here rather than `var(--motion-easing-standard)`, because that token is `ease-out` and swapping it is a second change to how the controls feel — it rides on PRA-153 with the missing sub-`fast` duration step.

## Dependencies

The form system builds on:

- **react-hook-form** - Form state management, validation, and field registration. The `Field` component uses `useFormContext` internally, so forms must be wrapped in a `FormProvider`.

## Usage

Wrap your form in a `Form` component and use `Field` for inputs:

```tsx
import { Form, Field } from "@canonical/react-ds-global-form";

function ContactForm() {
  const onSubmit = (data) => console.log(data);

  return (
    <Form onSubmit={onSubmit}>
      <Field
        name="email"
        inputType="email"
        label="Email address"
        description="We'll never share your email."
      />
      <Field
        name="message"
        inputType="textarea"
        label="Message"
      />
      <button type="submit">Send</button>
    </Form>
  );
}
```

### Form modes

`Form` wraps its children in a react-hook-form `FormProvider` and works in two modes:

- **Internal mode** (above) — pass `onSubmit`, and optionally `defaultValues` and a
  validation `mode`; `Form` creates the `useForm` instance for you. Best for a
  self-contained form.
- **External mode** — create the `useForm` instance yourself and pass it as
  `methods`. Because you own it, you can read `formState` (e.g. `isSubmitting`) and
  call its methods (`reset`, `setValue`, `watch`, …). Use this for async submits,
  shared state, or multi-step forms.

  ```tsx
  import { useForm } from "react-hook-form";

  const methods = useForm({ mode: "onBlur", defaultValues: { email: "" } });
  const { reset, formState: { isSubmitting } } = methods;

  <Form methods={methods} onSubmit={async (data) => { await save(data); reset(); }}>
    <Field name="email" inputType="email" label="Email" />
    <button type="submit" disabled={isSubmitting}>Send</button>
  </Form>;
  ```

  When you pass `methods`, `Form`'s own `defaultValues`/`mode` props are ignored —
  configure those on your `useForm` call.

This library is a thin layer over [react-hook-form](https://react-hook-form.com/)
(`^7.71`): validation rules (`registerProps`), `formState`, submission, field
arrays, and schema resolvers are all RHF's API. See the **Getting Started** guide
in Storybook for a full walkthrough with runnable examples, and the
[react-hook-form docs](https://react-hook-form.com/docs) for the complete surface.

## Field Switch Pattern

The `Field` component uses `inputType` to select the appropriate input component:

| inputType | Component | Description |
|-----------|-----------|-------------|
| `text`, `email`, `password`, `number`, `tel`, `url` | Text | Standard text inputs |
| `textarea` | Textarea | Multi-line text |
| `checkbox` | Checkbox | Boolean toggle |
| `range` | Range | Slider input |
| `select` | Select | Dropdown selection |
| `choices`, `rich-choices` | Choices | Radio buttons or checkboxes |
| `combobox` | Combobox | Searchable dropdown |
| `hidden` | Hidden | Hidden input |
| `custom` | Your component | Pass via `CustomComponent` prop |

Built-in fields provide form binding and field chrome. Every built-in `*Field` component (`TextField`, `TextareaField`, `SelectField`, `CheckboxField`, `SwitchField`, `ChoicesField`, `RichChoicesField`, `ComboboxField`, `NumberField`, `PasswordField`, `RangeField`, `DateField`, `TimeField`, `DateTimeField`, `FileUploadField`, `PhoneField`, `HiddenField`) is also exported directly from the package root alongside its `*FieldProps` type, so you can import only the fields a page uses without pulling in the full `Field` router. Custom fields are rendered directly and own their binding and chrome; compose them with the tree-shakeable `FieldLabel`, `FieldDescription` and `FieldError` exports (also available as `Field.Label`, `Field.Description` and `Field.Error`).

`FieldProps` is a discriminated union. When migrating from the previously unchecked type, preserve literal `inputType` values with `satisfies FieldProps[]`, provide `options` for selects (use `[]` when middleware supplies them) and a `label` or `controlLabel` for toggles. Extend it with a type intersection rather than `interface extends FieldProps`; use `FieldProps<CustomProps>` for a custom component with additional required props. Custom-field declarations require TypeScript 5.5 or newer: although `NoInfer` was introduced in 5.4, the reserved-prop conditional does not resolve correctly in 5.4.

Built-in `Field` variants determine the native input type from `inputType`; do not pass a separate native `type` prop. Custom components may define their own `type` prop.

### Custom Fields

For field types not covered by the built-ins, use `inputType="custom"`:

```tsx
import { Field } from "@canonical/react-ds-global-form";
import { MyColorPicker } from "./MyColorPicker";

<Field
  name="brandColor"
  inputType="custom"
  CustomComponent={MyColorPicker}
  label="Brand Color"
/>
```

Custom components receive the supplied props except `inputType`, `CustomComponent` and React's `key`. They must implement any needed registration, labels, errors, conditions and middleware themselves; `withWrapper` is internal. JSX checks the custom component's props. For typed maps, use `FieldProps<MyCustomProps>[]`; a map with different custom components needs a union of those types and narrowing before rendering each custom variant. See the Creating Custom Fields guide for an example.

### Standalone Inputs

Every input the Field pattern composes is also exported on its own: `TextInput`, `SelectInput`, `CheckboxInput`, `SwitchInput`, `RadioInput`, `NumberInput`, `PasswordInput`, `RangeInput`, `DateInput`, `TimeInput`, `DateTimeInput`, `ComboboxInput`, `PhoneInput`, `FileUploadInput`, `TextareaInput` and `HiddenInput`, each with its props type. They are presentational: no `<Form>`, no react-hook-form context and no label, so a control outside a form keeps the same input chrome. Name it with `aria-label`, or bring the field chrome with you: the label, description and error the built-in fields render are exported tree-shakeably as `FieldLabel`, `FieldDescription` and `FieldError` (and attached on `Field` as `Field.Label`, `Field.Description` and `Field.Error`), and work with any input.

```tsx
import { SelectInput } from "@canonical/react-ds-global-form";

<SelectInput
  aria-label="Language"
  value={locale}
  onChange={(event) => setLocale(event.target.value)}
  options={[
    { value: "en", label: "English", lang: "en" },
    { value: "fr", label: "français", lang: "fr" },
  ]}
/>
```

An option's optional `lang` marks a label written in another language, so assistive technology pronounces it correctly.

Use the chrome when a control needs a visible label or help text but is driven by controlled state rather than react-hook-form. Wire the label to the input with `htmlFor`/`id`, and point the input's `aria-describedby` at the description:

```tsx
import { Field, SelectInput } from "@canonical/react-ds-global-form";
// Or import { FieldDescription, FieldError, FieldLabel, SelectInput } for tree-shaking.

<Field.Label htmlFor="language" name="language">
  Language
</Field.Label>
<Field.Description id="language-description">
  Shown in the interface.
</Field.Description>
<SelectInput
  id="language"
  required
  aria-describedby="language-description"
  value={locale}
  onChange={(event) => setLocale(event.target.value)}
  options={options}
/>
```

When the value is rejected, render `Field.Error` (or `FieldError`) with an `id`, set `aria-invalid="true"` on the input, and point `aria-errormessage` (or `aria-describedby`) at that `id`. `Field.Error` carries `role="alert"`, so the message is announced when it appears.

These pieces are presentational: they hold no spacing of their own. `Form` uses `--form-field-block-gap` between fields, and the `Field` wrapper uses `--form-field-label-gap` between a label and its control. A layout built from the standalone pieces supplies those gaps itself, for example with the same tokens.

## Middleware Pattern

Middleware are higher-order components that wrap fields to add functionality. They compose via the `middleware` prop:

```tsx
<Field
  name="country"
  inputType="select"
  label="Country"
  options={[]}
  middleware={[addRESTOptions("/api/countries")]}
/>
```

The middleware signature is `(Component) => Component`. Multiple middleware compose in array order, with the first middleware as the outermost wrapper.

### Built-in Middleware

**addRESTOptions** - Fetches options from an API endpoint:

```tsx
import { addRESTOptions } from "@canonical/react-ds-global-form";

<Field
  name="category"
  inputType="select"
  options={[]}
  middleware={[
    addRESTOptions("/api/categories", {
      transformData: (data) => data.categories,
    }),
  ]}
/>
```

**addRESTValidation** - Validates field values against an API:

```tsx
import { addRESTValidation } from "@canonical/react-ds-global-form";

<Field
  name="username"
  inputType="text"
  middleware={[
    addRESTValidation("/api/validate-username", {
      debounceWait: 300,
      minLength: 3,
    }),
  ]}
/>
```

Custom middleware follows the same factory pattern: an outer function accepts configuration and returns a HOC.

## Conditional Display

Fields can conditionally render based on other field values:

```tsx
<Field
  name="company"
  inputType="text"
  label="Company"
  condition={({ accountType }) => accountType === "business"}
/>
```

`condition` receives every form value and runs again whenever one changes. The field renders only while it returns `true`; a hidden field is not rendered, and unless `unregisterOnUnmount` is `false` its value is dropped, so it is not submitted.

## Storybook

```bash
cd packages/react/ds-global-form
bun run storybook
```

The Storybook configuration includes MSW integration for mocking backend responses.

## Component Specifications

Form component specifications are defined in the [Design System Ontology](https://github.com/canonical/pragma-core/tree/main/packages/semantics/design-system).
