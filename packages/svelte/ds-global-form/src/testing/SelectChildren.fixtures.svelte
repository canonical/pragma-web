<script lang="ts">
  import { SelectField } from "../lib/component/SelectField/index.js";
  import { Field } from "../lib/pattern/Field/index.js";
  import { Form } from "../lib/pattern/Form/index.js";
  import { SelectInput } from "../lib/subcomponent/SelectInput/index.js";
  import type { FormOwner } from "../lib/utils/index.js";

  let {
    mode = "input",
    multiple = false,
    value = $bindable(),
    owner,
    form,
  }: {
    mode?: "input" | "field" | "routed" | "form";
    multiple?: boolean;
    value?: string | string[];
    owner?: FormOwner;
    /** The `id` of the form the bare input belongs to. */
    form?: string;
  } = $props();
</script>

{#snippet fruitOptions()}
  <option value="">Choose…</option>
  <optgroup label="Citrus">
    <option value="lemon">Lemon</option>
    <option value="lime">Lime</option>
  </optgroup>
  <optgroup label="Out of season" disabled>
    <option value="fig">Fig</option>
  </optgroup>
{/snippet}

{#if mode === "input"}
  <SelectInput aria-label="Fruit" {form} {multiple} bind:value>
    {@render fruitOptions()}
  </SelectInput>
  <output data-testid="bound">{JSON.stringify(value ?? null)}</output>
{:else if mode === "field"}
  <SelectField name="fruit" label="Fruit" {multiple} bind:value>
    {@render fruitOptions()}
  </SelectField>
  <output data-testid="bound">{JSON.stringify(value ?? null)}</output>
{:else if mode === "routed"}
  <Field inputType="select" name="fruit" label="Fruit" {multiple} bind:value>
    {@render fruitOptions()}
  </Field>
  <output data-testid="bound">{JSON.stringify(value ?? null)}</output>
{:else}
  <Form {owner}>
    <Field
      inputType="select"
      name="grouped"
      label="Grouped"
      options={[
        { value: "", label: "Any" },
        {
          label: "Citrus",
          options: [
            { value: "lemon", label: "Lemon" },
            { value: "lime", label: "Lime" },
          ],
        },
        {
          label: "Out of season",
          disabled: true,
          options: [{ value: "fig", label: "Fig" }],
        },
      ]}
    />
    <Field
      inputType="select"
      name="groupedMulti"
      label="Grouped multi"
      multiple
      options={[
        {
          label: "Citrus",
          options: [
            { value: "lemon", label: "Lemon" },
            { value: "lime", label: "Lime" },
          ],
        },
      ]}
    />
    <Field inputType="select" name="custom" label="Custom">
      {@render fruitOptions()}
    </Field>
    <Field inputType="select" name="customMulti" label="Custom multi" multiple>
      {@render fruitOptions()}
    </Field>
  </Form>
{/if}
