<script lang="ts">
  import {
    CheckboxField,
    ChoicesField,
    Form,
    type FormOwner,
    HiddenField,
    SelectField,
    SwitchField,
    TextField,
  } from "../lib/index.js";

  let {
    owner,
    onblur,
    explicitValue = $bindable(),
    explicitGroup = $bindable(),
  }: {
    owner?: FormOwner;
    onblur?: (event: FocusEvent) => void;
    explicitValue?: string;
    explicitGroup?: string[];
  } = $props();
</script>

<Form {owner} onsubmit={(event) => event.preventDefault()}>
  <TextField name="email" inputType="email" label="Email" {onblur} />
  <SelectField
    name="plan"
    label="Plan"
    options={[
      { value: "free", label: "Free" },
      { value: "pro", label: "Pro" },
    ]}
  />
  <CheckboxField name="terms" label="Terms" isOptional />
  <CheckboxField
    name="toppings"
    controlValue="cheese"
    controlLabel="Cheese"
    isOptional
  />
  <CheckboxField
    name="toppings"
    controlValue="olives"
    controlLabel="Olives"
    isOptional
    condition={(values) => values.showOlives !== false}
  />
  <SwitchField name="alerts" label="Alerts" isOptional />
  <ChoicesField
    name="role"
    label="Role"
    options={[
      { value: "dev", label: "Developer" },
      { value: "ops", label: "Operator" },
    ]}
  />
  <HiddenField
    name="secret"
    condition={(values) => values.showSecret !== false}
  />
  {#if explicitValue !== undefined}
    <TextField
      name="email"
      label="Explicit Email"
      error="Explicit error"
      bind:value={explicitValue}
    />
    <output data-explicit-value>{explicitValue}</output>
  {/if}
  {#if explicitGroup !== undefined}
    <CheckboxField
      name="toppings"
      controlValue="ham"
      controlLabel="Explicit Ham"
      isOptional
      bind:group={explicitGroup}
    />
    <output data-explicit-group>{JSON.stringify(explicitGroup)}</output>
  {/if}
</Form>
