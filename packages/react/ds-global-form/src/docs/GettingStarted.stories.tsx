import { Button } from "@canonical/react-ds-global";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Fragment, useState } from "react";
import { type FieldValues, useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import Field from "../lib/pattern/Field/Field.js";
import Form from "../lib/pattern/Form/Form.js";

const noop = (data: Record<string, unknown>) => console.log(data);

/** Small readout so the examples visibly show the submitted values. */
function SubmittedValues({ data }: { data: Record<string, unknown> | null }) {
  if (!data) return null;
  return (
    <pre
      style={{
        marginBlockStart: "1rem",
        padding: "0.75rem",
        background: "var(--color-background-neutral-subtle, #f4f4f4)",
        borderRadius: "0.25rem",
        fontSize: "0.85em",
        overflowX: "auto",
      }}
    >
      Submitted: {JSON.stringify(data, null, 2)}
    </pre>
  );
}

const meta = {
  title: "Documentation/Getting Started/Examples",
  // `grid: "responsive"` (from @canonical/storybook-addon-utils) renders each
  // example inside a `.grid.responsive` so the form's subgrid resolves its
  // columns — and the grid mode stays switchable from the toolbar.
  parameters: { layout: "padded", grid: "responsive" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const BasicForm: Story = {
  name: "Basic form",
  render: () => (
    <Form onSubmit={noop}>
      <Field name="name" inputType="text" label="Full name" />
      <Field
        name="email"
        inputType="text"
        label="Email address"
        registerProps={{ required: "Email is required" }}
      />
      <Field
        name="message"
        inputType="textarea"
        label="Message"
        description="Maximum 500 characters"
      />
      <Button type="submit">Send</Button>
    </Form>
  ),
};

export const InternalMode: Story = {
  name: "Form — internal mode",
  render: () => {
    const [submitted, setSubmitted] = useState<Record<string, unknown> | null>(
      null,
    );
    // `Form` owns the useForm instance — pass onSubmit, and optionally
    // defaultValues and a validation mode. Simplest for a self-contained form.
    return (
      <>
        <Form
          onSubmit={setSubmitted}
          defaultValues={{ name: "Ada", email: "" }}
          mode="onBlur"
        >
          <Field name="name" inputType="text" label="Full name" />
          <Field
            name="email"
            inputType="text"
            label="Email address"
            registerProps={{ required: "Email is required" }}
          />
          <Button type="submit">Send</Button>
        </Form>
        <SubmittedValues data={submitted} />
      </>
    );
  },
};

export const ExternalMode: Story = {
  name: "Form — external mode",
  render: () => {
    const [submitted, setSubmitted] = useState<Record<string, unknown> | null>(
      null,
    );
    // You own the useForm instance, so you can read `formState` (e.g.
    // `isSubmitting`) and call methods like `reset` — useful for async submits,
    // shared/multi-step state, or a "reset" button.
    const methods = useForm<FieldValues>({
      mode: "onBlur",
      defaultValues: { name: "", email: "" },
    });
    const {
      reset,
      formState: { isSubmitting },
    } = methods;

    const onSubmit = async (data: Record<string, unknown>) => {
      // Simulate an async request so `isSubmitting` is observable.
      await new Promise((resolve) => setTimeout(resolve, 800));
      setSubmitted(data);
      reset(); // clear back to defaultValues after a successful submit
    };

    return (
      <>
        <Form methods={methods} onSubmit={onSubmit}>
          <Field name="name" inputType="text" label="Full name" />
          <Field
            name="email"
            inputType="text"
            label="Email address"
            registerProps={{ required: "Email is required" }}
          />
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Send"}
          </Button>
        </Form>
        <SubmittedValues data={submitted} />
      </>
    );
  },
};

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Enter a valid email"),
});

export const SchemaValidation: Story = {
  name: "Schema validation",
  render: () => {
    const [submitted, setSubmitted] = useState<Record<string, unknown> | null>(
      null,
    );
    // One schema validates the whole form through a resolver, as documented.
    // `Form` takes untyped methods, so the resolver is typed for them.
    const methods = useForm<FieldValues>({
      resolver: zodResolver<FieldValues, unknown, FieldValues>(schema),
      defaultValues: { name: "", email: "" },
    });

    return (
      <>
        <Form methods={methods} onSubmit={setSubmitted}>
          <Field name="name" inputType="text" label="Full name" />
          <Field name="email" inputType="text" label="Email address" />
          <Button type="submit">Send</Button>
        </Form>
        <SubmittedValues data={submitted} />
      </>
    );
  },
};

export const NestedFields: Story = {
  name: "Nested fields",
  render: () => {
    const [submitted, setSubmitted] = useState<Record<string, unknown> | null>(
      null,
    );
    // A dotted name reads and writes a nested value.
    return (
      <>
        <Form
          onSubmit={setSubmitted}
          defaultValues={{ name: "Ada", address: { city: "", postcode: "" } }}
        >
          <Field name="name" inputType="text" label="Full name" />
          <Field name="address.city" inputType="text" label="City" />
          <Field name="address.postcode" inputType="text" label="Postcode" />
          <Button type="submit">Save</Button>
        </Form>
        <SubmittedValues data={submitted} />
      </>
    );
  },
};

export const FieldArrays: Story = {
  name: "Field arrays",
  render: () => {
    const [submitted, setSubmitted] = useState<Record<string, unknown> | null>(
      null,
    );
    // useFieldArray keeps a list of repeated fields: each item has a stable
    // `id` to key it, and its fields are named by index.
    const methods = useForm<FieldValues>({
      defaultValues: { contacts: [{ name: "Ada", email: "ada@example.com" }] },
    });
    const { fields, append, remove, move } = useFieldArray({
      control: methods.control,
      name: "contacts",
    });

    return (
      <>
        <Form methods={methods} onSubmit={setSubmitted}>
          {fields.map((field, index) => (
            <Fragment key={field.id}>
              <Field
                name={`contacts.${index}.name`}
                inputType="text"
                label={`Contact ${index + 1} name`}
              />
              <Field
                name={`contacts.${index}.email`}
                inputType="email"
                label={`Contact ${index + 1} email`}
              />
              <div>
                <Button
                  type="button"
                  disabled={index === 0}
                  onClick={() => move(index, index - 1)}
                >
                  Move up
                </Button>
                <Button type="button" onClick={() => remove(index)}>
                  Remove
                </Button>
              </div>
            </Fragment>
          ))}
          <div>
            <Button
              type="button"
              onClick={() => append({ name: "", email: "" })}
            >
              Add contact
            </Button>
            <Button type="submit">Save</Button>
          </div>
        </Form>
        <SubmittedValues data={submitted} />
      </>
    );
  },
};

export const CheckboxGroup: Story = {
  name: "Checkbox group",
  render: () => {
    const [submitted, setSubmitted] = useState<Record<string, unknown> | null>(
      null,
    );
    // Checkboxes that share a name hold the values of the checked ones.
    return (
      <>
        <Form onSubmit={setSubmitted} defaultValues={{ toppings: ["cheese"] }}>
          {["cheese", "ham", "olives"].map((topping) => (
            <Field
              key={topping}
              name="toppings"
              inputType="checkbox"
              value={topping}
              controlLabel={topping}
              isOptional
            />
          ))}
          <Button type="submit">Order</Button>
        </Form>
        <SubmittedValues data={submitted} />
      </>
    );
  },
};

export const InputTypes: Story = {
  name: "Input types",
  render: () => (
    <Form onSubmit={noop}>
      <Field name="text" inputType="text" label="Text" />
      <Field
        name="select"
        inputType="select"
        label="Select"
        options={[
          { value: "a", label: "Option A" },
          { value: "b", label: "Option B" },
          { value: "c", label: "Option C" },
        ]}
      />
      <Field
        name="checkbox"
        inputType="checkbox"
        label="I agree to the terms"
      />
      <Field name="range" inputType="range" label="Volume" min={0} max={100} />
      <Field name="date" inputType="date" label="Start date" />
      <Field name="color" inputType="color" label="Brand color" />
    </Form>
  ),
};

export const WithValidation: Story = {
  name: "Validation",
  render: () => (
    <Form onSubmit={noop} mode="onBlur">
      <Field
        name="email"
        inputType="text"
        label="Email"
        registerProps={{
          required: "Email is required",
          pattern: {
            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            message: "Enter a valid email address",
          },
        }}
      />
      <Field
        name="age"
        inputType="text"
        label="Age"
        registerProps={{
          required: "Age is required",
          min: { value: 18, message: "Must be at least 18" },
        }}
      />
      <Field name="bio" inputType="textarea" label="Bio" isOptional />
      <Button type="submit">Submit</Button>
    </Form>
  ),
};

export const ConditionalField: Story = {
  name: "Conditional field",
  render: () => (
    <Form onSubmit={noop}>
      <Field
        name="role"
        inputType="select"
        label="Role"
        options={[
          { value: "individual", label: "Individual" },
          { value: "company", label: "Company" },
        ]}
      />
      <Field
        name="company_name"
        inputType="text"
        label="Company name"
        condition={({ role }) => role === "company"}
      />
      <Button type="submit">Continue</Button>
    </Form>
  ),
};

export const SideLayout: Story = {
  name: "Side layout",
  render: () => (
    <Form onSubmit={noop} className="form-layout-side">
      <Field name="first_name" inputType="text" label="First name" />
      <Field name="last_name" inputType="text" label="Last name" />
      <Field name="email" inputType="text" label="Email address" />
      <Button type="submit">Save</Button>
    </Form>
  ),
};
