<script lang="ts">
  import { Field } from "../lib/pattern/index.js";
  import { bindRemoteField } from "../lib/utils/index.js";
  import CustomScore from "./CustomScore.svelte";
  import type { RemoteFieldsInput, RemoteFormFields } from "./types.js";

  // Remote fields seeded only through `defaultValue` (no `fields.set()`).
  let { fields }: { fields: RemoteFormFields<RemoteFieldsInput> } = $props();

  const options = [
    { value: "a", label: "A" },
    { value: "b", label: "B" },
  ];
</script>

<form>
  <Field {...bindRemoteField(fields.text, "text", { defaultValue: "Ada" })} label="Text" />
  <Field {...bindRemoteField(fields.number, "number", { defaultValue: 42 })} label="Number" />
  <Field {...bindRemoteField(fields.textarea, "textarea", { defaultValue: "Hello" })} label="Textarea" />
  <Field {...bindRemoteField(fields.date, "date", { defaultValue: "2026-05-01" })} label="Date" />
  <Field {...bindRemoteField(fields.time, "time", { defaultValue: "09:30" })} label="Time" />
  <Field {...bindRemoteField(fields.datetime, "datetime", { defaultValue: "2026-05-01T09:30" })} label="Date and time" />
  <Field {...bindRemoteField(fields.range, "range", { defaultValue: 6 })} label="Range" min={0} max={10} />
  <Field {...bindRemoteField(fields.phone, "phone", { defaultValue: "+12025550100" })} label="Phone" />
  <Field {...bindRemoteField(fields.checkbox, "checkbox", { defaultValue: true })} controlLabel="Checkbox" isOptional />
  <Field {...bindRemoteField(fields.switch, "switch", { defaultValue: true })} label="Switch" isOptional />
  <Field {...bindRemoteField(fields.hidden, "hidden", { defaultValue: 7 })} />
  <Field {...bindRemoteField(fields.select, "select", { defaultValue: "b" })} label="Select" {options} />
  <Field {...bindRemoteField(fields.selectMany, "select", { multiple: true, defaultValue: ["a"] })} label="Select many" {options} />
  <Field {...bindRemoteField(fields.choices, "choices", { defaultValue: "b" })} label="Choices" {options} />
  <Field {...bindRemoteField(fields.choicesMany, "choices", { multiple: true, defaultValue: ["a"] })} label="Choices many" {options} />
  <Field {...bindRemoteField(fields.rating, "rating", { defaultValue: 4 })} label="Rating" />
  <Field {...bindRemoteField(fields.color, "color", { defaultValue: "#e95420" })} label="Color" />
  <Field {...bindRemoteField(fields.custom, "custom", { type: "number", defaultValue: 3 })} label="Custom" component={CustomScore} step={1} />
</form>
