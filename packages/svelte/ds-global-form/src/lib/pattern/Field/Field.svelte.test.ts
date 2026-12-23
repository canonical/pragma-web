import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import DirectOwnedForm from "../../../testing/DirectOwnedForm.fixtures.svelte";
import FieldChrome from "../../../testing/FieldChrome.fixtures.svelte";
import {
  Bound,
  CustomScore,
  OwnedForm,
  readBound,
} from "../../../testing/index.js";
import OwnedDirectField from "../../../testing/OwnedDirectField.fixtures.svelte";
import {
  CheckboxField,
  ChoicesField,
  ComboboxField,
  createFormState,
  DateField,
  DateTimeField,
  FieldDescription,
  FieldError,
  FieldLabel,
  FileUploadField,
  type FormOwner,
  HiddenField,
  NumberField,
  PasswordField,
  PhoneField,
  RangeField,
  RichChoicesField,
  SelectField,
  SwitchField,
  TextareaField,
  TextField,
  TimeField,
} from "../../index.js";
import { Field } from "./index.js";

const options = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
];
const file = new File(["x"], "x.txt", { lastModified: 3 });

const fieldCases: [string, Record<string, unknown>, string, unknown][] = [
  ["text", { inputType: "text" }, "input[type=text]", "v"],
  ["email", { inputType: "email" }, "input[type=email]", "v"],
  ["password", { inputType: "password" }, "input[type=password]", "v"],
  ["number", { inputType: "number" }, "input[type=number]", 3],
  ["textarea", { inputType: "textarea" }, "textarea", "v"],
  ["select", { inputType: "select", options }, "select", "a"],
  [
    "choices",
    { inputType: "choices", options },
    "fieldset.ds.form-choices",
    "a",
  ],
  [
    "rich-choices",
    { inputType: "rich-choices", options },
    "fieldset.ds.form-rich-choices",
    "a",
  ],
  ["checkbox", { inputType: "checkbox" }, "input.ds.form-checkbox", true],
  ["switch", { inputType: "switch" }, "input.ds.form-switch", true],
  ["hidden", { inputType: "hidden" }, "input[type=hidden]", "v"],
  ["range", { inputType: "range", min: 0, max: 10 }, ".ds.range-control", 3],
  ["date", { inputType: "date" }, "input[type=date]", "2026-01-01"],
  ["time", { inputType: "time" }, "input[type=time]", "10:00"],
  [
    "datetime",
    { inputType: "datetime" },
    "input[type=datetime-local]",
    "2026-01-01T10:00",
  ],
  ["file", { inputType: "file" }, ".ds.input.file-upload", [file]],
  ["phone", { inputType: "phone" }, ".ds.input.phone", "+15551234567"],
  ["combobox", { inputType: "combobox", options }, ".ds.combobox-input", "a"],
];

describe("Field", () => {
  it.each(fieldCases)(
    "routes %s to its field",
    async (_type, props, selector) => {
      const page = await render(Field, {
        name: "f",
        label: "F",
        type: "x",
        ...props,
      } as never);
      expect(page.container.querySelector(selector)).not.toBeNull();
    },
  );

  it("binds a value whose type follows the input type", async () => {
    const text = await render(Bound, {
      of: Field,
      inputType: "text",
      name: "t",
      value: "",
    });
    await userEvent.type(text.getByRole("textbox"), "ok");
    await expect.poll(() => readBound(text.container)).toBe("ok");

    const toggle = await render(Bound, {
      of: Field,
      inputType: "checkbox",
      name: "c",
      label: "C",
    });
    (toggle.getByRole("checkbox").element() as HTMLElement).click();
    await expect.poll(() => readBound(toggle.container)).toBe(true);

    const files = await render(Bound, {
      of: Field,
      inputType: "file",
      name: "u",
    });
    await userEvent.upload(
      files.container.querySelector("input[type=file]") as HTMLInputElement,
      file,
    );
    expect(files.container.querySelector(".file-name")?.textContent).toBe(
      "x.txt",
    );
  });

  it("renders a custom component without chrome, forwarding every prop and binding its value", async () => {
    const page = await render(Bound, {
      of: Field,
      inputType: "custom",
      component: CustomScore,
      name: "score",
      label: "Score",
      description: "Out of ten",
      error: "Too low",
      step: 2,
      value: 4,
    });
    expect(page.container.querySelector(".ds.field")).toBeNull();
    const input = page.container.querySelector("input") as HTMLInputElement;
    expect(input.name).toBe("score");
    expect(input.step).toBe("2");
    expect(input.value).toBe("4");
    expect(page.container.querySelector(".score")?.textContent).toBe("Score");
    expect(
      page.container.querySelector(".score-description")?.textContent,
    ).toBe("Out of ten");
    expect(page.container.querySelector(".score-error")?.textContent).toBe(
      "Too low",
    );
    await userEvent.fill(input, "6");
    await expect.poll(() => readBound(page.container)).toBe(6);
  });

  it.each(fieldCases)(
    "drops the %s value when the field becomes hidden",
    async (_type, props, _selector, value) => {
      const shown = { of: Field, name: "f", label: "F", ...props };
      const page = await render(Bound, {
        ...shown,
        value,
        condition: () => true,
      });
      expect(readBound(page.container)).not.toBeNull();
      await page.rerender({ ...shown, condition: () => false });
      await expect.poll(() => readBound(page.container)).toBeNull();
    },
  );

  it("keeps the value of a field hidden from the start", async () => {
    const page = await render(Bound, {
      of: Field,
      inputType: "text",
      name: "f",
      value: "kept",
      condition: () => false,
    });
    expect(page.container.querySelector("input")).toBeNull();
    expect(readBound(page.container)).toBe("kept");
  });

  it("hides a field whose condition fails", async () => {
    const page = await render(Field, {
      inputType: "text",
      name: "company",
      label: "Company",
      condition: () => false,
    });
    expect(page.container.querySelector(".ds.field")).toBeNull();
  });

  it("exposes FieldLabel, FieldDescription, and FieldError both standalone and on Field", async () => {
    expect(Field.Label).toBe(FieldLabel);
    expect(Field.Description).toBe(FieldDescription);
    expect(Field.Error).toBe(FieldError);

    const page = await render(FieldChrome);
    expect(page.getByText("Email").element().className).toContain(
      "ds field-label",
    );
    expect(page.getByText("Work address").element().className).toContain(
      "ds field-description",
    );
    expect(page.getByText("Email is required").element().className).toContain(
      "ds field-error",
    );
    expect(page.getByText("Name").element().className).toContain(
      "ds field-label",
    );
    expect(page.getByText("Display name").element().className).toContain(
      "ds field-description",
    );
    expect(page.getByText("Name is too short").element().className).toContain(
      "ds field-error",
    );
  });

  it("connects direct *Field components to an enclosing Form owner", async () => {
    const owner = createFormState<Record<string, unknown>>({
      defaultValues: {
        email: "ada@example.com",
        plan: "free",
        toppings: ["cheese", "olives"],
        role: "dev",
        secret: "s1",
        showOlives: true,
        showSecret: true,
      },
      validate: (values) => ({
        email: values.email ? undefined : "Email is required",
      }),
      mode: "onBlur",
    });
    const onblur = vi.fn();
    const page = await render(DirectOwnedForm, {
      owner,
      onblur,
      explicitValue: "local@example.com",
      explicitGroup: [],
    });

    const email = page.getByLabelText(/^Email$/);
    await expect.element(email).toHaveValue("ada@example.com");
    await userEvent.clear(email);
    await userEvent.tab();
    await expect.poll(() => owner.touched.email).toBe(true);
    expect(onblur).toHaveBeenCalledOnce();
    await expect.element(page.getByText("Email is required")).toBeVisible();

    await userEvent.fill(email, "grace@example.com");
    await page.getByLabelText("Plan").selectOptions("pro");
    (page.getByLabelText("Terms").element() as HTMLElement).click();
    (page.getByLabelText("Alerts").element() as HTMLElement).click();
    (page.getByLabelText("Operator").element() as HTMLElement).click();

    await expect
      .poll(() => $state.snapshot(owner.values))
      .toMatchObject({
        email: "grace@example.com",
        plan: "pro",
        terms: true,
        alerts: true,
        role: "ops",
        secret: "s1",
        toppings: ["cheese", "olives"],
      });

    // Conditional display drops only this checkbox's controlValue and the hidden value.
    owner.setValue("showOlives", false);
    owner.setValue("showSecret", false);
    flushSync();
    expect($state.snapshot(owner.values.toppings)).toEqual(["cheese"]);
    expect(owner.values.secret).toBeUndefined();

    // Explicit bindings and errors win over the owner.
    const explicitEmail = page.getByLabelText("Explicit Email");
    await expect.element(explicitEmail).toHaveValue("local@example.com");
    await expect.element(page.getByText("Explicit error")).toBeVisible();
    await userEvent.type(explicitEmail, "!");
    await expect
      .poll(
        () =>
          page.container.querySelector("[data-explicit-value]")?.textContent,
      )
      .toBe("local@example.com!");
    expect(owner.values.email).toBe("grace@example.com");

    (page.getByLabelText("Explicit Ham").element() as HTMLElement).click();
    await expect
      .poll(
        () =>
          page.container.querySelector("[data-explicit-group]")?.textContent,
      )
      .toBe('["ham"]');
    expect($state.snapshot(owner.values.toppings)).toEqual(["cheese"]);
  });

  it("supports direct *Field components standalone outside a Form", async () => {
    const page = await render(Bound, {
      of: TextField,
      name: "email",
      label: "Email",
      value: "ada@example.com",
      error: "Check address",
    });
    const input = page.getByLabelText("Email");
    await expect.element(input).toHaveValue("ada@example.com");
    await expect.element(page.getByText("Check address")).toBeVisible();
    await userEvent.type(input, "!");
    await expect.poll(() => readBound(page.container)).toBe("ada@example.com!");
  });

  it("does not double-blur or double-write when rendering through Field inside an owned Form", async () => {
    const values = $state<Record<string, unknown>>({ email: "" });
    const setValue = vi.fn((name: string, next: unknown) => {
      values[name] = next;
    });
    const blur = vi.fn();
    const owner: FormOwner = { values, setValue, blur };
    const page = await render(OwnedForm, {
      owner,
      fields: [{ name: "email", inputType: "email", label: "Email" }],
    });

    const input = page.getByLabelText("Email");
    await userEvent.fill(input, "a@b.c");
    expect(setValue).toHaveBeenCalledTimes(1);
    await userEvent.tab();
    expect(blur).toHaveBeenCalledTimes(1);
    expect(blur).toHaveBeenCalledWith("email");
  });

  it.each([
    ["CheckboxField", CheckboxField, { label: "F" }, true],
    ["ChoicesField", ChoicesField, { label: "F", options }, "a"],
    ["ComboboxField", ComboboxField, { label: "F", options }, "a"],
    ["DateField", DateField, { label: "F" }, "2026-01-01"],
    ["DateTimeField", DateTimeField, { label: "F" }, "2026-01-01T10:00"],
    ["FileUploadField", FileUploadField, { label: "F" }, [file]],
    ["HiddenField", HiddenField, {}, "v"],
    ["NumberField", NumberField, { label: "F" }, 3],
    ["PasswordField", PasswordField, { label: "F" }, "secret"],
    ["PhoneField", PhoneField, { label: "F" }, "+15551234567"],
    ["RangeField", RangeField, { label: "F", min: 0, max: 10 }, 3],
    ["RichChoicesField", RichChoicesField, { label: "F", options }, "a"],
    ["SelectField", SelectField, { label: "F", options }, "a"],
    ["SwitchField", SwitchField, { label: "F" }, true],
    ["TextareaField", TextareaField, { label: "F" }, "v"],
    ["TextField", TextField, { label: "F" }, "v"],
    ["TimeField", TimeField, { label: "F" }, "10:00"],
  ])(
    "wires exported %s to an enclosing Form owner",
    async (_name, FieldComponent, extraProps, initial) => {
      const owner = createFormState<Record<string, unknown>>({
        defaultValues: { f: initial },
        errors: { f: "Owner message" },
      });
      const page = await render(OwnedDirectField, {
        owner,
        of: FieldComponent,
        name: "f",
        ...extraProps,
      });
      expect(page.container.querySelector("form")).not.toBeNull();
      if (FieldComponent !== HiddenField) {
        await expect.element(page.getByText("Owner message")).toBeVisible();
      }
    },
  );
});
