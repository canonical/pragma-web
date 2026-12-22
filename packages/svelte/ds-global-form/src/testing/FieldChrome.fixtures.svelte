<script lang="ts">
  import {
    Field,
    FieldDescription,
    FieldError,
    FieldLabel,
  } from "../lib/index.js";
</script>

<div>
  <FieldLabel name="email" for="email-id">Email</FieldLabel>
  <FieldDescription id="email-desc">Work address</FieldDescription>
  <FieldError id="email-err">Email is required</FieldError>
  <Field.Label name="name" for="name-id" isOptional>Name</Field.Label>
  <Field.Description id="name-desc">Display name</Field.Description>
  <Field.Error id="name-err">Name is too short</Field.Error>
</div>
