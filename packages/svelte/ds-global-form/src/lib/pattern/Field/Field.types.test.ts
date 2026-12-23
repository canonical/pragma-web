// Type-checked by svelte-check, never run: verifies generic option value types
// across presentational controls, field components, Field, and bindRemoteField.
import { createRemoteForm } from "../../../testing/index.js";
import { Choices, ChoicesField } from "../../component/ChoicesField/index.js";
import { ComboboxField } from "../../component/ComboboxField/index.js";
import {
  type RichChoiceOption,
  RichChoices,
  RichChoicesField,
} from "../../component/RichChoicesField/index.js";
import { SelectField } from "../../component/SelectField/index.js";
import { ComboboxInput } from "../../subcomponent/ComboboxInput/index.js";
import type { ComboboxItem } from "../../subcomponent/ComboboxPopover/index.js";
import { SelectInput } from "../../subcomponent/SelectInput/index.js";
import type {
  Option,
  OptionGroup,
  SelectOption,
} from "../../subcomponent/types.js";
import { bindRemoteField } from "../../utils/index.js";
import Field from "./Field.svelte";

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

const singlePlan: Plan = "basic";
const multiplePlans: Plan[] = ["basic", "pro"];
const deepPartialPlans: (Plan | undefined)[] = ["basic", undefined];
const plainString: string = "anything";
const plainStrings: string[] = ["a", "b"];

// SelectInput: single, multiple, grouped, DeepPartial, plain string, and rejections
SelectInput({}, { options: planOptions, value: singlePlan });
SelectInput({}, { options: planOptions, multiple: true, value: multiplePlans });
SelectInput(
  {},
  { options: planOptions, multiple: true, value: deepPartialPlans },
);
SelectInput({}, { options: groupedPlanOptions, value: singlePlan });
SelectInput({}, { options: plainOptions, value: plainString });
SelectInput({}, { options: plainOptions, multiple: true, value: plainStrings });
// @ts-expect-error: "enterprise" is not in Plan
SelectInput({}, { options: typedPlanOptions, value: "enterprise" });
// @ts-expect-error: "other" is not in Plan
SelectInput({}, { options: planOptions, multiple: true, value: ["other"] });
// @ts-expect-error: "enterprise" is not in grouped Plan options
SelectInput({}, { options: groupedPlanOptions, value: "enterprise" });

// SelectField: single, multiple, grouped, DeepPartial, plain string, and rejections
SelectField({}, { name: "plan", options: planOptions, value: singlePlan });
SelectField(
  {},
  { name: "plans", options: planOptions, multiple: true, value: multiplePlans },
);
SelectField(
  {},
  {
    name: "plans",
    options: planOptions,
    multiple: true,
    value: deepPartialPlans,
  },
);
SelectField(
  {},
  { name: "plan", options: groupedPlanOptions, value: singlePlan },
);
SelectField({}, { name: "plain", options: plainOptions, value: plainString });
SelectField(
  {},
  {
    name: "plan",
    options: typedPlanOptions,
    // @ts-expect-error: "enterprise" is not in Plan
    value: "enterprise",
  },
);
SelectField(
  {},
  {
    name: "plans",
    options: groupedPlanOptions,
    multiple: true,
    // @ts-expect-error: "other" is not in Plan
    value: ["other"],
  },
);

// ComboboxInput and ComboboxField: single, multiple, plain string, callbacks, and rejections
ComboboxInput(
  {},
  {
    options: comboboxPlanOptions,
    value: singlePlan,
    onchange: (next) => {
      const chosen: Plan | Plan[] | undefined = next;
      void chosen;
    },
    filterOption: (option) => {
      const candidate: Plan = option.value;
      return candidate === "pro";
    },
  },
);
ComboboxInput(
  {},
  { options: comboboxPlanOptions, multiple: true, value: deepPartialPlans },
);
ComboboxInput({}, { options: plainOptions, value: plainString });
// @ts-expect-error: "enterprise" is not in Plan
ComboboxInput({}, { options: comboboxPlanOptions, value: "enterprise" });
ComboboxField(
  {},
  { name: "plan", options: comboboxPlanOptions, value: singlePlan },
);
ComboboxField(
  {},
  {
    name: "plan",
    options: comboboxPlanOptions,
    // @ts-expect-error: "enterprise" is not in Plan
    value: "enterprise",
  },
);
Field(
  {},
  {
    inputType: "combobox",
    name: "plans",
    options: comboboxPlanOptions,
    multiple: true,
    value: multiplePlans,
  },
);

// Choices: single, multiple, DeepPartial, plain string, and rejections
Choices({}, { name: "plan", options: planOptions, value: singlePlan });
Choices(
  {},
  {
    name: "plans",
    options: planOptions,
    isMultiple: true,
    value: multiplePlans,
  },
);
Choices(
  {},
  {
    name: "plans",
    options: planOptions,
    isMultiple: true,
    value: deepPartialPlans,
  },
);
Choices({}, { name: "plain", options: plainOptions, value: plainString });
// @ts-expect-error: "enterprise" is not in Plan
Choices({}, { name: "plan", options: typedPlanOptions, value: "enterprise" });
Choices(
  {},
  // @ts-expect-error: "other" is not in Plan
  { name: "plans", options: planOptions, isMultiple: true, value: ["other"] },
);

// ChoicesField: single, multiple, DeepPartial, plain string, and rejections
ChoicesField({}, { name: "plan", options: planOptions, value: singlePlan });
ChoicesField(
  {},
  {
    name: "plans",
    options: planOptions,
    isMultiple: true,
    value: multiplePlans,
  },
);
ChoicesField(
  {},
  {
    name: "plans",
    options: planOptions,
    isMultiple: true,
    value: deepPartialPlans,
  },
);
ChoicesField({}, { name: "plain", options: plainOptions, value: plainString });
ChoicesField(
  {},
  // @ts-expect-error: "enterprise" is not in Plan
  { name: "plan", options: typedPlanOptions, value: "enterprise" },
);

// RichChoices: single, multiple, DeepPartial, plain string, and rejections
RichChoices({}, { name: "plan", options: richPlanOptions, value: singlePlan });
RichChoices(
  {},
  {
    name: "plans",
    options: richPlanOptions,
    isMultiple: true,
    value: multiplePlans,
  },
);
RichChoices(
  {},
  {
    name: "plans",
    options: richPlanOptions,
    isMultiple: true,
    value: deepPartialPlans,
  },
);
RichChoices({}, { name: "plain", options: plainOptions, value: plainString });
RichChoices(
  {},
  // @ts-expect-error: "enterprise" is not in Plan
  { name: "plan", options: richPlanOptions, value: "enterprise" },
);

// RichChoicesField: single, multiple, DeepPartial, plain string, and rejections
RichChoicesField(
  {},
  { name: "plan", options: richPlanOptions, value: singlePlan },
);
RichChoicesField(
  {},
  {
    name: "plans",
    options: richPlanOptions,
    isMultiple: true,
    value: multiplePlans,
  },
);
RichChoicesField(
  {},
  {
    name: "plans",
    options: richPlanOptions,
    isMultiple: true,
    value: deepPartialPlans,
  },
);
RichChoicesField(
  {},
  { name: "plain", options: plainOptions, value: plainString },
);
RichChoicesField(
  {},
  // @ts-expect-error: "enterprise" is not in Plan
  { name: "plan", options: richPlanOptions, value: "enterprise" },
);

// Field: select, choices, rich-choices (single, multiple, grouped, DeepPartial, plain, rejections)
Field(
  {},
  {
    inputType: "select",
    name: "plan",
    options: planOptions,
    value: singlePlan,
  },
);
Field(
  {},
  {
    inputType: "select",
    name: "plans",
    options: groupedPlanOptions,
    multiple: true,
    value: deepPartialPlans,
  },
);
Field(
  {},
  {
    inputType: "choices",
    name: "plan",
    options: planOptions,
    value: singlePlan,
  },
);
Field(
  {},
  {
    inputType: "choices",
    name: "plans",
    options: planOptions,
    isMultiple: true,
    value: multiplePlans,
  },
);
Field(
  {},
  {
    inputType: "rich-choices",
    name: "plan",
    options: richPlanOptions,
    value: singlePlan,
  },
);
Field(
  {},
  {
    inputType: "rich-choices",
    name: "plans",
    options: richPlanOptions,
    isMultiple: true,
    value: deepPartialPlans,
  },
);
Field(
  {},
  {
    inputType: "select",
    name: "plain",
    options: plainOptions,
    value: plainString,
  },
);
Field(
  {},
  // @ts-expect-error: "enterprise" is not in Plan
  {
    inputType: "select",
    name: "plan",
    options: typedPlanOptions,
    value: "enterprise",
  },
);
Field(
  {},
  // @ts-expect-error: "other" is not in Plan
  {
    inputType: "choices",
    name: "plan",
    options: typedPlanOptions,
    value: "other",
  },
);
Field(
  {},
  // @ts-expect-error: "enterprise" is not in Plan
  {
    inputType: "rich-choices",
    name: "plan",
    options: richPlanOptions,
    value: "enterprise",
  },
);

// Remote form integration with union-literal fields
type RemotePlanInput = {
  plan?: Plan;
  plans?: Plan[];
  other?: "enterprise";
};

const remoteForm = createRemoteForm<RemotePlanInput>({});

Field(
  {},
  {
    ...bindRemoteField(remoteForm.fields.plan, "select"),
    label: "Plan",
    options: planOptions,
  },
);
Field(
  {},
  {
    ...bindRemoteField(remoteForm.fields.plans, "choices", { multiple: true }),
    label: "Plans",
    options: planOptions,
  },
);
Field(
  {},
  {
    ...bindRemoteField(remoteForm.fields.plans, "rich-choices", {
      multiple: true,
    }),
    label: "Rich plans",
    options: richPlanOptions,
  },
);
Field(
  {},
  // @ts-expect-error: remote field value "enterprise" does not match Plan options
  {
    ...bindRemoteField(remoteForm.fields.other, "select"),
    label: "Wrong",
    options: typedPlanOptions,
  },
);
