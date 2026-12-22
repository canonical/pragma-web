import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { FieldProps } from "../../lib/pattern/index.js";
import { bindRemoteForm, createFormState } from "../../lib/utils/index.js";
import {
  CustomScore,
  createRemoteForm,
  OwnedForm,
  RemoteFields,
  type RemoteFieldsInput,
} from "../index.js";

const options = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
];

/** One field per `Field` kind, including multiple variants and WIP fields. */
const allFields: FieldProps[] = [
  { inputType: "text", name: "text", label: "Text" },
  { inputType: "email", name: "email", label: "Email" },
  { inputType: "tel", name: "tel", label: "Tel" },
  { inputType: "url", name: "url", label: "URL" },
  { inputType: "password", name: "password", label: "Password" },
  { inputType: "number", name: "number", label: "Number" },
  { inputType: "textarea", name: "textarea", label: "Textarea" },
  { inputType: "select", name: "select", label: "Select", options },
  {
    inputType: "select",
    name: "selectMany",
    label: "Select many",
    multiple: true,
    options,
  },
  { inputType: "date", name: "date", label: "Date" },
  { inputType: "time", name: "time", label: "Time" },
  { inputType: "datetime", name: "datetime", label: "Date and time" },
  { inputType: "range", name: "range", label: "Range", min: 0, max: 10 },
  { inputType: "phone", name: "phone", label: "Phone" },
  { inputType: "file", name: "file", label: "File" },
  { inputType: "file", name: "files", label: "Files", multiple: true },
  { inputType: "choices", name: "choices", label: "Choices", options },
  {
    inputType: "choices",
    name: "choicesMany",
    label: "Choices many",
    isMultiple: true,
    options,
  },
  {
    inputType: "rich-choices",
    name: "richChoices",
    label: "Rich choices",
    options,
  },
  {
    inputType: "rich-choices",
    name: "richChoicesMany",
    label: "Rich choices many",
    isMultiple: true,
    options,
  },
  { inputType: "checkbox", name: "checkbox", controlLabel: "Checkbox" },
  {
    inputType: "checkbox",
    name: "checkboxGroup",
    controlLabel: "Group A",
    controlValue: "a",
  },
  { inputType: "switch", name: "switch", label: "Switch" },
  { inputType: "hidden", name: "hidden" },
  { inputType: "color", name: "color", label: "Color" },
  { inputType: "combobox", name: "combobox", label: "Combobox", options },
  {
    inputType: "combobox",
    name: "comboboxMany",
    label: "Combobox many",
    isMultiple: true,
    options,
  },
  { inputType: "rating", name: "rating", label: "Rating" },
  {
    inputType: "custom",
    name: "custom",
    label: "Custom",
    component: CustomScore,
    step: 1,
  } as never,
];

describe("Mounting fields with undefined values does not write", () => {
  it.each([
    ["on initial mount", true],
    ["when dynamically mounted after the form", false],
  ])(
    "triggers zero setValue calls with createFormState %s",
    async (_label, initiallyShown) => {
      const owner = createFormState<Record<string, unknown>>({});
      const setValue = vi.spyOn(owner, "setValue");
      const page = await render(OwnedForm, {
        owner,
        fields: allFields,
        show: initiallyShown,
      });
      if (!initiallyShown) {
        await page.rerender({ owner, fields: allFields, show: true });
      }
      flushSync();

      expect(setValue).not.toHaveBeenCalled();
      expect($state.snapshot(owner.values)).toEqual({});

      (
        page
          .getByRole("checkbox", { name: /^Checkbox/ })
          .element() as HTMLElement
      ).click();
      (page.getByRole("switch").element() as HTMLElement).click();
      await userEvent.selectOptions(page.getByLabelText("Select"), "b");
      await expect.poll(() => owner.values.checkbox).toBe(true);
      await expect.poll(() => owner.values.switch).toBe(true);
      await expect.poll(() => owner.values.select).toBe("b");
      expect(setValue).toHaveBeenCalledTimes(3);
    },
  );

  it.each([
    ["on initial mount", true],
    ["when dynamically mounted after the form", false],
  ])(
    "triggers zero set calls with bindRemoteForm %s",
    async (_label, initiallyShown) => {
      const onSet = vi.fn();
      const form = createRemoteForm<
        RemoteFieldsInput & { checkboxGroup?: string[] }
      >({}, onSet);
      const owner = bindRemoteForm(form);
      const page = await render(OwnedForm, {
        owner,
        fields: allFields,
        show: initiallyShown,
      });
      if (!initiallyShown) {
        await page.rerender({ owner, fields: allFields, show: true });
      }
      flushSync();

      expect(onSet).not.toHaveBeenCalled();

      (
        page
          .getByRole("checkbox", { name: /^Checkbox/ })
          .element() as HTMLElement
      ).click();
      (page.getByRole("switch").element() as HTMLElement).click();
      await userEvent.selectOptions(page.getByLabelText("Select"), "b");
      await expect.poll(() => form.fields.checkbox.value()).toBe(true);
      await expect.poll(() => form.fields.switch.value()).toBe(true);
      await expect.poll(() => form.fields.select.value()).toBe("b");
      expect(onSet).toHaveBeenCalledTimes(3);
    },
  );

  it.each([
    ["on initial mount", true],
    ["when dynamically mounted after the form", false],
  ])(
    "triggers zero set calls with bindRemoteField %s",
    async (_label, initiallyShown) => {
      const onSet = vi.fn();
      const form = createRemoteForm<RemoteFieldsInput>({}, onSet);
      const page = await render(RemoteFields, {
        fields: form.fields,
        show: initiallyShown,
      });
      if (!initiallyShown) {
        await page.rerender({ fields: form.fields, show: true });
      }
      flushSync();

      expect(onSet).not.toHaveBeenCalled();

      (
        page
          .getByRole("checkbox", { name: /^Checkbox/ })
          .element() as HTMLElement
      ).click();
      (page.getByRole("switch").element() as HTMLElement).click();
      await userEvent.selectOptions(page.getByLabelText("Select"), "b");
      await expect.poll(() => form.fields.checkbox.value()).toBe(true);
      await expect.poll(() => form.fields.switch.value()).toBe(true);
      await expect.poll(() => form.fields.select.value()).toBe("b");
      expect(onSet).toHaveBeenCalledTimes(3);
    },
  );

  it("skips redundant owner writes when hiding an unset field", async () => {
    let shown = $state(true);
    const owner = createFormState<Record<string, unknown>>({});
    const setValue = vi.spyOn(owner, "setValue");
    await render(OwnedForm, {
      owner,
      fields: [
        {
          inputType: "checkbox",
          name: "terms",
          controlLabel: "Terms",
          condition: () => shown,
        },
        {
          inputType: "select",
          name: "plan",
          label: "Plan",
          options,
          condition: () => shown,
        },
      ],
    });
    expect(setValue).not.toHaveBeenCalled();

    shown = false;
    flushSync();
    expect(setValue).not.toHaveBeenCalled();
  });
});
