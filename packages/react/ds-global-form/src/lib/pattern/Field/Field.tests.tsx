import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { useFormContext } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import {
  CheckboxField,
  ChoicesField,
  ComboboxField,
  ComboboxInput,
  type ComboboxItem,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  type FieldProps,
  Form,
  HiddenField,
  type InputProps,
  type Option,
  type OptionGroup,
  type RichChoiceOption,
  RichChoicesField,
  SelectField,
  SelectInput,
  type SelectOption,
  SwitchField,
  TextField,
} from "../../../index.js";
import { Choices } from "../../component/ChoicesField/Choices.js";
import { RichChoices } from "../../component/RichChoicesField/RichChoices.js";

type CodeProps = InputProps<{ label: string; maxCharacters: number }>;

function CodeField({ name, label, maxCharacters, registerProps }: CodeProps) {
  const { register } = useFormContext();
  return (
    <label>
      {label}
      <input maxLength={maxCharacters} {...register(name, registerProps)} />
    </label>
  );
}

type PrefixProps = InputProps<{ label: string; prefix: string }>;

function PrefixField({ name, label, prefix }: PrefixProps) {
  const { register } = useFormContext();
  return (
    <label>
      {label}
      <input placeholder={prefix} {...register(name)} />
    </label>
  );
}

type Definition =
  | { kind: "builtin"; field: Exclude<FieldProps, { inputType: "custom" }> }
  | {
      kind: "code";
      field: Extract<FieldProps<CodeProps>, { inputType: "custom" }>;
    }
  | {
      kind: "prefix";
      field: Extract<FieldProps<PrefixProps>, { inputType: "custom" }>;
    };

const definitions: Definition[] = [
  {
    kind: "builtin",
    field: { inputType: "text", name: "title", label: "Title" },
  },
  {
    kind: "code",
    field: {
      inputType: "custom",
      CustomComponent: CodeField,
      name: "code",
      label: "Code",
      maxCharacters: 8,
    },
  },
  {
    kind: "prefix",
    field: {
      inputType: "custom",
      CustomComponent: PrefixField,
      name: "prefix",
      label: "Prefix",
      prefix: "Example",
    },
  },
];

const invalidDefinition: Definition = {
  kind: "code",
  // @ts-expect-error a prefix component cannot be paired with code props
  field: {
    inputType: "custom",
    CustomComponent: PrefixField,
    name: "wrong",
    label: "Wrong",
    maxCharacters: 8,
  },
};
void invalidDefinition;

function MappedField({ definition }: { definition: Definition }) {
  switch (definition.kind) {
    case "builtin":
      return <Field {...definition.field} />;
    case "code":
      return <Field {...definition.field} />;
    case "prefix":
      return <Field {...definition.field} />;
  }
}

type Plan = "basic" | "pro";

const planOptions = [
  { value: "basic", label: "Basic" },
  { value: "pro", label: "Pro" },
] as const;

const typedPlanOptions: readonly Option<Plan>[] = [
  { value: "basic", label: "Basic" },
  { value: "pro", label: "Pro" },
];

const groupedPlanOptions: readonly SelectOption<Plan>[] = [
  {
    label: "Plans",
    options: [
      { value: "basic", label: "Basic" },
      { value: "pro", label: "Pro" },
    ],
  } satisfies OptionGroup<Option<Plan>>,
];

const comboboxPlanOptions: readonly ComboboxItem<Plan>[] = [
  { value: "basic", label: "Basic", count: 3 },
  {
    id: "paid",
    label: "Paid",
    options: [{ value: "pro", label: "Pro", count: 1 }],
  },
];

const richPlanOptions: readonly RichChoiceOption<Plan>[] = [
  { value: "basic", label: "Basic" },
  { value: "pro", label: "Pro" },
];

const plainOptions: Option[] = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
];

// Compile-time verification of generic option value inference and rejections.
function _optionValueTypeChecks(
  singlePlan: Plan,
  multiplePlans: Plan[],
  partialPlans: (Plan | undefined)[],
  plainString: string,
  plainStrings: string[],
  onPlanChange: (value: Plan | Plan[]) => void,
) {
  return (
    <>
      <SelectInput name="plan" options={planOptions} value={singlePlan} />
      <SelectInput
        name="plans"
        options={planOptions}
        multiple
        value={multiplePlans}
      />
      <SelectInput
        name="partial"
        options={planOptions}
        multiple
        value={partialPlans}
      />
      <SelectInput
        name="grouped"
        options={groupedPlanOptions}
        defaultValue={singlePlan}
      />
      <SelectInput name="plain" options={plainOptions} value={plainString} />
      <SelectInput
        name="plainMany"
        options={plainOptions}
        multiple
        value={plainStrings}
      />
      <SelectInput
        name="wrong"
        options={typedPlanOptions}
        // @ts-expect-error: "enterprise" is not in Plan
        value="enterprise"
      />
      <SelectInput
        name="wrongMulti"
        options={planOptions}
        multiple
        // @ts-expect-error: "other" is not in Plan
        value={["other"]}
      />
      <SelectInput
        name="wrongGrouped"
        options={groupedPlanOptions}
        // @ts-expect-error: "enterprise" is not in grouped Plan options
        defaultValue="enterprise"
      />

      <SelectField name="plan" options={planOptions} value={singlePlan} />
      <SelectField
        name="plans"
        options={groupedPlanOptions}
        multiple
        value={multiplePlans}
      />
      <SelectField name="plain" options={plainOptions} value={plainString} />
      <SelectField
        name="wrong"
        options={typedPlanOptions}
        // @ts-expect-error: "enterprise" is not in Plan
        value="enterprise"
      />
      <SelectField
        name="wrongMulti"
        options={groupedPlanOptions}
        multiple
        // @ts-expect-error: "other" is not in Plan
        value={["other"]}
      />

      <ComboboxInput
        options={comboboxPlanOptions}
        value={singlePlan}
        onChange={(next) => {
          const chosen: Plan | Plan[] | undefined = next;
          void chosen;
        }}
        filterOption={(option) => {
          const candidate: Plan = option.value;
          return candidate === "pro";
        }}
      />
      <ComboboxInput
        options={comboboxPlanOptions}
        multiple
        value={partialPlans}
      />
      <ComboboxInput options={plainOptions} value={plainString} />
      <ComboboxInput
        options={comboboxPlanOptions}
        // @ts-expect-error: "enterprise" is not in Plan
        value="enterprise"
      />
      <ComboboxInput
        options={comboboxPlanOptions}
        multiple
        // @ts-expect-error: "other" is not in Plan
        defaultValue={["other"]}
      />

      <ComboboxField
        name="plan"
        options={comboboxPlanOptions}
        value={singlePlan}
      />
      <ComboboxField name="plain" options={plainOptions} value={plainString} />
      <ComboboxField
        name="wrong"
        options={comboboxPlanOptions}
        // @ts-expect-error: "enterprise" is not in Plan
        value="enterprise"
      />

      <Choices
        name="plan"
        options={planOptions}
        value={singlePlan}
        onChange={onPlanChange}
      />
      <Choices
        name="plans"
        options={planOptions}
        isMultiple
        value={multiplePlans}
        onChange={(next) => {
          const checked: Plan | Plan[] = next;
          void checked;
        }}
      />
      <Choices
        name="partial"
        options={planOptions}
        isMultiple
        value={partialPlans}
      />
      <Choices name="plain" options={plainOptions} value={plainString} />
      <Choices
        name="wrong"
        options={typedPlanOptions}
        // @ts-expect-error: "enterprise" is not in Plan
        value="enterprise"
      />
      <Choices
        name="wrongMulti"
        options={planOptions}
        isMultiple
        // @ts-expect-error: "other" is not in Plan
        value={["other"]}
      />

      <ChoicesField name="plan" options={planOptions} value={singlePlan} />
      <ChoicesField
        name="plans"
        options={planOptions}
        isMultiple
        value={multiplePlans}
      />
      <ChoicesField name="plain" options={plainOptions} value={plainString} />
      <ChoicesField
        name="wrong"
        options={typedPlanOptions}
        // @ts-expect-error: "enterprise" is not in Plan
        value="enterprise"
      />

      <RichChoices
        name="plan"
        options={richPlanOptions}
        value={singlePlan}
        onChange={onPlanChange}
      />
      <RichChoices
        name="plans"
        options={richPlanOptions}
        isMultiple
        value={multiplePlans}
      />
      <RichChoices name="plain" options={plainOptions} value={plainString} />
      <RichChoices
        name="wrong"
        options={richPlanOptions}
        // @ts-expect-error: "enterprise" is not in Plan
        value="enterprise"
      />

      <RichChoicesField
        name="plan"
        options={richPlanOptions}
        value={singlePlan}
      />
      <RichChoicesField
        name="plans"
        options={richPlanOptions}
        isMultiple
        value={partialPlans}
      />
      <RichChoicesField
        name="plain"
        options={plainOptions}
        value={plainString}
      />
      <RichChoicesField
        name="wrong"
        options={richPlanOptions}
        // @ts-expect-error: "enterprise" is not in Plan
        value="enterprise"
      />

      <Field
        inputType="select"
        name="plan"
        options={planOptions}
        value={singlePlan}
      />
      <Field
        inputType="select"
        name="plans"
        options={groupedPlanOptions}
        multiple
        value={partialPlans}
      />
      <Field
        inputType="choices"
        name="plan"
        options={planOptions}
        value={singlePlan}
      />
      <Field
        inputType="choices"
        name="plans"
        options={planOptions}
        isMultiple
        value={multiplePlans}
      />
      <Field
        inputType="rich-choices"
        name="plan"
        options={richPlanOptions}
        value={singlePlan}
      />
      <Field
        inputType="rich-choices"
        name="plans"
        options={richPlanOptions}
        isMultiple
        value={partialPlans}
      />
      <Field
        inputType="select"
        name="plain"
        options={plainOptions}
        value={plainString}
      />
      <Field
        inputType="select"
        name="wrong"
        options={typedPlanOptions}
        // @ts-expect-error: "enterprise" is not in Plan
        value="enterprise"
      />
      <Field
        inputType="combobox"
        name="plans"
        options={comboboxPlanOptions}
        multiple
        value={multiplePlans}
      />
      <Field
        inputType="combobox"
        name="wrong"
        options={comboboxPlanOptions}
        // @ts-expect-error: "enterprise" is not in Plan
        value="enterprise"
      />
      <Field
        inputType="choices"
        name="wrong"
        options={typedPlanOptions}
        // @ts-expect-error: "other" is not in Plan
        value="other"
      />
      <Field
        inputType="rich-choices"
        name="wrong"
        options={richPlanOptions}
        // @ts-expect-error: "enterprise" is not in Plan
        value="enterprise"
      />
    </>
  );
}
void _optionValueTypeChecks;

describe("Field component", () => {
  it("keeps built-in native types on the server when extra props supply a type", () => {
    const conflicting = { type: "search" };
    const text = { inputType: "email" as const, name: "email", ...conflicting };
    const date = { inputType: "date" as const, name: "date", ...conflicting };
    const checkbox = {
      inputType: "checkbox" as const,
      name: "checkbox",
      label: "Checkbox",
      ...conflicting,
    };
    const html = renderToStaticMarkup(
      <Form onSubmit={() => {}}>
        {/* @ts-expect-error exercise an extra runtime prop from JavaScript */}
        <Field {...text} placeholder="Email" />
        {/* @ts-expect-error exercise an extra runtime prop from JavaScript */}
        <Field {...date} min="2020-01-01" />
        {/* @ts-expect-error exercise an extra runtime prop from JavaScript */}
        <Field {...checkbox} />
      </Form>,
    );

    expect(html).toContain('type="email"');
    expect(html).toContain('type="date"');
    expect(html).toContain('type="checkbox"');
    expect(html).not.toContain('type="search"');
    expect(html).toContain('placeholder="Email"');
    expect(html).toContain('min="2020-01-01"');
  });

  it("forwards a custom component's own type and unrelated props", () => {
    const received = vi.fn();
    const Custom = (props: { name: string; id: number; type: string }) => {
      received(props);
      return null;
    };
    render(
      <Field
        inputType="custom"
        CustomComponent={Custom}
        name="x"
        id={1}
        type="own"
      />,
    );
    expect(received).toHaveBeenCalledWith({ name: "x", id: 1, type: "own" });
  });

  it("does not forward a structurally supplied CustomComponent to built-in controls", () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    try {
      const extra = { CustomComponent: "unexpected-prop" };
      const fields = [
        { inputType: "text" as const, name: "title", label: "Title", ...extra },
        {
          inputType: "select" as const,
          name: "choice",
          label: "Choice",
          options: [{ value: "a", label: "A" }],
          ...extra,
        },
        {
          inputType: "checkbox" as const,
          name: "enabled",
          label: "Enabled",
          ...extra,
        },
      ];
      const { container } = render(
        <Form onSubmit={() => {}}>
          {fields.map((field) => (
            <Field key={field.name} {...field} />
          ))}
        </Form>,
      );

      expect(screen.getByLabelText("Title")).toHaveAttribute("type", "text");
      expect(screen.getByLabelText("Choice")).toBeInTheDocument();
      expect(screen.getByLabelText("Enabled")).toHaveAttribute(
        "type",
        "checkbox",
      );
      expect(container.querySelector("[customcomponent]")).toBeNull();
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });

  it("consumes routing props rather than forwarding them to a custom component", () => {
    const received = vi.fn();
    const Custom = (props: { name: string; caption: string }) => {
      received(props);
      return <span>{props.caption}</span>;
    };

    render(
      <Field
        inputType="custom"
        CustomComponent={Custom}
        name="example"
        caption="Example"
      />,
    );

    expect(received).toHaveBeenCalledWith({
      name: "example",
      caption: "Example",
    });
  });

  it("passes custom props to a form-bound custom component", async () => {
    const onSubmit = vi.fn();
    render(
      <Form onSubmit={onSubmit}>
        <Field
          inputType="custom"
          CustomComponent={CodeField}
          name="code"
          label="Code"
          maxCharacters={8}
        />
        <button type="submit">Submit</button>
      </Form>,
    );
    const input = screen.getByLabelText("Code");
    expect(input).toHaveAttribute("maxlength", "8");
    fireEvent.change(input, { target: { value: "ABC" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toEqual({ code: "ABC" });
  });

  it("renders and submits a mixed map of built-in and different custom fields", async () => {
    const onSubmit = vi.fn();
    render(
      <Form onSubmit={onSubmit}>
        {definitions.map((definition) => (
          <MappedField key={definition.field.name} definition={definition} />
        ))}
        <button type="submit">Submit</button>
      </Form>,
    );
    const code = screen.getByLabelText("Code");
    const prefix = screen.getByLabelText("Prefix");
    expect(code).toHaveAttribute("maxlength", "8");
    expect(prefix).toHaveAttribute("placeholder", "Example");
    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "A" },
    });
    fireEvent.change(code, { target: { value: "B" } });
    fireEvent.change(prefix, { target: { value: "C" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toEqual({
      title: "A",
      code: "B",
      prefix: "C",
    });
  });

  it("supports option groups and custom children on select fields", async () => {
    const onSubmit = vi.fn();
    render(
      <Form onSubmit={onSubmit}>
        <Field
          inputType="select"
          name="grouped"
          label="Grouped"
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
          <optgroup label="Berries">
            <option value="blueberry">Blueberry</option>
            <option value="strawberry">Strawberry</option>
          </optgroup>
        </Field>
        <button type="submit">Submit</button>
      </Form>,
    );
    fireEvent.change(screen.getByLabelText("Grouped"), {
      target: { value: "lime" },
    });
    fireEvent.change(screen.getByLabelText("Custom"), {
      target: { value: "strawberry" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toEqual({
      grouped: "lime",
      custom: "strawberry",
    });
  });

  it("exposes FieldLabel, FieldDescription, and FieldError both standalone and on Field", () => {
    expect(Field.Label).toBe(FieldLabel);
    expect(Field.Description).toBe(FieldDescription);
    expect(Field.Error).toBe(FieldError);

    render(
      <div>
        <FieldLabel name="email" htmlFor="email-id">
          Email
        </FieldLabel>
        <FieldDescription id="email-desc">Work address</FieldDescription>
        <FieldError id="email-err">Email is required</FieldError>
        <Field.Label name="name" htmlFor="name-id" isOptional>
          Name
        </Field.Label>
        <Field.Description id="name-desc">Display name</Field.Description>
        <Field.Error id="name-err">Name is too short</Field.Error>
      </div>,
    );

    expect(screen.getByText("Email")).toHaveClass("ds", "field-label");
    expect(screen.getByText("Work address")).toHaveClass(
      "ds",
      "field-description",
    );
    expect(screen.getByText("Email is required")).toHaveClass(
      "ds",
      "field-error",
    );
    expect(screen.getByText("Name")).toHaveClass("ds", "field-label");
    expect(screen.getByText("Display name")).toHaveClass(
      "ds",
      "field-description",
    );
    expect(screen.getByText("Name is too short")).toHaveClass(
      "ds",
      "field-error",
    );
  });

  it("renders and submits root-exported individual *Field components inside Form", async () => {
    const onSubmit = vi.fn();
    render(
      <Form
        onSubmit={onSubmit}
        defaultValues={{ token: "abc", plan: "free", role: "dev" }}
      >
        <TextField name="email" inputType="email" label="Email" />
        <SelectField
          name="plan"
          label="Plan"
          options={[
            { value: "free", label: "Free" },
            { value: "pro", label: "Pro" },
          ]}
        />
        <CheckboxField name="terms" label="Terms" isOptional />
        <SwitchField name="alerts" label="Alerts" isOptional />
        <ChoicesField
          name="role"
          label="Role"
          options={[
            { value: "dev", label: "Developer" },
            { value: "ops", label: "Operator" },
          ]}
        />
        <HiddenField name="token" />
        <button type="submit">Submit</button>
      </Form>,
    );

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "ada@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Plan"), {
      target: { value: "pro" },
    });
    fireEvent.click(screen.getByLabelText("Terms"));
    fireEvent.click(screen.getByLabelText("Alerts"));
    fireEvent.click(screen.getByLabelText("Operator"));
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toEqual({
      email: "ada@example.com",
      plan: "pro",
      terms: true,
      alerts: true,
      role: "ops",
      token: "abc",
    });
  });
});

// The chrome is exported tree-shakeably and attached to the pattern as static
// members, so a control driven by controlled state can be labelled without a
// <Form>/FormProvider.
describe("Field chrome (standalone)", () => {
  it("labels a standalone input through htmlFor", () => {
    render(
      <>
        <Field.Label htmlFor="language" name="language">
          Language
        </Field.Label>
        <SelectInput
          id="language"
          options={[
            { value: "en", label: "English" },
            { value: "fr", label: "français" },
          ]}
        />
      </>,
    );

    const input = screen.getByRole("combobox");
    expect(screen.getByLabelText("Language")).toBe(input);
    expect(input).toHaveAttribute("id", "language");
    expect(screen.getByText("Language")).toHaveClass("ds", "field-label");
  });

  it("renders a description and an error without a form context", () => {
    render(
      <>
        <Field.Description id="language-description">
          Shown in the interface.
        </Field.Description>
        <Field.Error>Choose a language.</Field.Error>
      </>,
    );

    expect(screen.getByText("Shown in the interface.")).toHaveClass(
      "ds",
      "field-description",
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a language.");
  });

  it("renders the chrome to static HTML", () => {
    const html = renderToStaticMarkup(
      <>
        <Field.Label htmlFor="language" name="language">
          Language
        </Field.Label>
        <SelectInput
          id="language"
          options={[{ value: "en", label: "English" }]}
        />
      </>,
    );

    expect(html).toContain("ds field-label");
    expect(html).toContain('for="language"');
    expect(html).toContain('id="language"');
  });
});
