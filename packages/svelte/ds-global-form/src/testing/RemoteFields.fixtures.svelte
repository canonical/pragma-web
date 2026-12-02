<script lang="ts" module>
  /** A remote form's input with one field per `Field` kind. */
  export type RemoteFieldsInput = {
    text?: string;
    email?: string;
    tel?: string;
    url?: string;
    password?: string;
    number?: number;
    checkbox?: boolean;
    switch?: boolean;
    hidden?: number;
    range?: number;
    rating?: number;
    select?: string;
    selectMany?: string[];
    combobox?: string;
    comboboxMany?: string[];
    choices?: string;
    choicesMany?: string[];
    richChoices?: string;
    richChoicesMany?: string[];
    textarea?: string;
    date?: string;
    time?: string;
    datetime?: string;
    file?: File;
    files?: File[];
    color?: string;
    phone?: string;
    custom?: number;
  };
</script>

<script lang="ts">
  import type { RemoteFormFields } from "@sveltejs/kit";
  import { Field } from "../lib/pattern/index.js";
  import bindRemoteField from "../lib/utils/remoteForm/bindRemoteField.js";
  import CustomScore from "./CustomScore.svelte";

  // Every `Field` kind spread from a remote form field: svelte-check checks
  // that each binding fits its field, and the tests read the posted names.
  let { fields }: { fields: RemoteFormFields<RemoteFieldsInput> } = $props();

  const options = [
    { value: "a", label: "A" },
    { value: "b", label: "B" },
  ];
</script>

<form>
  <Field {...bindRemoteField(fields.text, "text")} label="Text" />
  <Field {...bindRemoteField(fields.email, "email")} label="Email" />
  <Field {...bindRemoteField(fields.tel, "tel")} label="Tel" />
  <Field {...bindRemoteField(fields.url, "url")} label="URL" />
  <Field {...bindRemoteField(fields.password, "password")} label="Password" />
  <Field {...bindRemoteField(fields.number, "number")} label="Number" />
  <Field {...bindRemoteField(fields.checkbox, "checkbox")} controlLabel="Checkbox" />
  <Field {...bindRemoteField(fields.switch, "switch")} label="Switch" />
  <Field {...bindRemoteField(fields.hidden, "hidden")} />
  <Field {...bindRemoteField(fields.range, "range")} label="Range" min={0} max={10} />
  <Field {...bindRemoteField(fields.rating, "rating")} label="Rating" />
  <Field {...bindRemoteField(fields.select, "select")} label="Select" {options} />
  <Field {...bindRemoteField(fields.selectMany, "select", { multiple: true })} label="Select many" {options} />
  <Field {...bindRemoteField(fields.combobox, "combobox")} label="Combobox" {options} />
  <Field {...bindRemoteField(fields.comboboxMany, "combobox", { multiple: true })} label="Combobox many" {options} />
  <Field {...bindRemoteField(fields.choices, "choices")} label="Choices" {options} />
  <Field {...bindRemoteField(fields.choicesMany, "choices", { multiple: true })} label="Choices many" {options} />
  <Field {...bindRemoteField(fields.richChoices, "rich-choices")} label="Rich choices" {options} />
  <Field {...bindRemoteField(fields.richChoicesMany, "rich-choices", { multiple: true })} label="Rich choices many" {options} />
  <Field {...bindRemoteField(fields.textarea, "textarea")} label="Textarea" />
  <Field {...bindRemoteField(fields.date, "date")} label="Date" />
  <Field {...bindRemoteField(fields.time, "time")} label="Time" />
  <Field {...bindRemoteField(fields.datetime, "datetime")} label="Date and time" />
  <Field {...bindRemoteField(fields.file, "file")} label="File" />
  <Field {...bindRemoteField(fields.files, "file", { multiple: true })} label="Files" />
  <Field {...bindRemoteField(fields.color, "color")} label="Color" />
  <Field {...bindRemoteField(fields.phone, "phone")} label="Phone" />
  <Field {...bindRemoteField(fields.custom, "custom", { type: "number" })} label="Custom" component={CustomScore} step={1} />
</form>
