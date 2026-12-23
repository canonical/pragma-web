<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import { Field } from "../../../index.js";
  import { SelectInput } from "../../SelectInput/index.js";
  import Component from "./Label.svelte";

  const { Story } = defineMeta({
    title: "subcomponents/Field.Label",
    component: Component,
  });
</script>

<!--
Default ("required") marking: a required field gets a "*" marker after the
label, drawn as a CSS pseudo-element so it never enters the accessible name.
-->
<Story name="Default" args={{ name: "email" }}>
  {#snippet template(args)}
    <Component {...args}>What is your email ?</Component>
  {/snippet}
</Story>

<!--
In the default ("required") mode an optional field carries no marker at all —
only the required ones are tagged.
-->
<Story name="Optional No Marker" args={{ name: "name", isOptional: true }}>
  {#snippet template(args)}
    <Component {...args}>What is your name ?</Component>
  {/snippet}
</Story>

<!--
The alternate ("optional") convention: optional fields are tagged
"(optional)" after the label, required ones are left unmarked.
-->
<Story
  name="Optional Marked"
  args={{ name: "name", isOptional: true, requiredIndicator: "optional" }}
>
  {#snippet template(args)}
    <Component {...args}>What is your name ?</Component>
  {/snippet}
</Story>

<!-- This represents a label for a fieldset, where we do not need an actual html label -->
<Story name="Semantic Label" args={{ name: "email", tag: "span" }}>
  {#snippet template(args)}
    <Component {...args}>Email</Component>
  {/snippet}
</Story>

<!--
The chrome can label a presentational input directly, without a form: wire
`Field.Label` (or the tree-shakeable `FieldLabel`) to the control with
`for`/`id` and point the control's `aria-describedby` at `Field.Description`
(or `FieldDescription`). The pieces carry no spacing of their own: `Form` uses
`--form-field-block-gap` between fields, and the `Field` wrapper uses
`--form-field-label-gap` between label and control. Supply gaps yourself when
composing the standalone pieces.
-->
<Story name="With Standalone Input" args={{ name: "language" }}>
  {#snippet template(args)}
    <div style="display: grid; row-gap: var(--form-field-label-gap)">
      <Field.Label {...args} for="standalone-language">Language</Field.Label>
      <Field.Description id="standalone-language-description">
        Shown in the interface.
      </Field.Description>
      <SelectInput
        id="standalone-language"
        required
        aria-describedby="standalone-language-description"
        options={[
          { value: "en", label: "English" },
          { value: "fr", label: "français" },
        ]}
      />
    </div>
  {/snippet}
</Story>
