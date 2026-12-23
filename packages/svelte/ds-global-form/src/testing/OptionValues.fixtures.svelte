<script lang="ts">
  import {
    Choices,
    ChoicesField,
  } from "../lib/component/ChoicesField/index.js";
  import { ComboboxField } from "../lib/component/ComboboxField/index.js";
  import {
    type RichChoiceOption,
    RichChoices,
    RichChoicesField,
  } from "../lib/component/RichChoicesField/index.js";
  import { SelectField } from "../lib/component/SelectField/index.js";
  import { Field } from "../lib/pattern/Field/index.js";
  import { ComboboxInput } from "../lib/subcomponent/ComboboxInput/index.js";
  import type { ComboboxItem } from "../lib/subcomponent/ComboboxPopover/index.js";
  import { SelectInput } from "../lib/subcomponent/SelectInput/index.js";
  import type { Option, SelectOption } from "../lib/subcomponent/types.js";
  import { bindRemoteField } from "../lib/utils/index.js";
  import { createRemoteForm } from "./index.js";

  type Plan = "basic" | "pro";

  const planOptions = [
    { value: "basic", label: "Basic" },
    { value: "pro", label: "Pro" },
  ] as const;

  const groupedPlanOptions: readonly SelectOption<Plan>[] = [
    {
      label: "Plans",
      options: [
        { value: "basic", label: "Basic" },
        { value: "pro", label: "Pro" },
      ],
    },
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

  let plan = $state<Plan>("basic");
  let optionalPlan = $state<Plan | undefined>(undefined);
  let plans = $state<Plan[]>(["basic"]);
  let deepPartialPlans = $state<(Plan | undefined)[]>(["basic"]);
  let plain = $state<string>("a");
  let plainMany = $state<string[]>(["a"]);

  const remoteForm = createRemoteForm<{ plan?: Plan; plans?: Plan[] }>({});
</script>

<SelectInput options={planOptions} bind:value={plan} />
<SelectInput options={groupedPlanOptions} bind:value={optionalPlan} />
<SelectInput options={planOptions} multiple bind:value={plans} />
<SelectInput options={planOptions} multiple bind:value={deepPartialPlans} />
<SelectInput options={plainOptions} bind:value={plain} />
<SelectInput options={plainOptions} multiple bind:value={plainMany} />

<SelectField name="plan" label="Plan" options={planOptions} bind:value={plan} />
<SelectField name="plans" label="Plans" multiple options={groupedPlanOptions} bind:value={plans} />
<SelectField name="dp" label="DP" multiple options={planOptions} bind:value={deepPartialPlans} />

<ComboboxInput options={comboboxPlanOptions} bind:value={optionalPlan} />
<ComboboxInput options={comboboxPlanOptions} multiple bind:value={plans} />
<ComboboxInput options={plainOptions} bind:value={plain} />
<ComboboxField name="plan" label="Plan" options={comboboxPlanOptions} bind:value={optionalPlan} />

<Choices name="plan" options={planOptions} bind:value={plan} />
<Choices name="plans" isMultiple options={planOptions} bind:value={plans} />
<Choices name="dp" isMultiple options={planOptions} bind:value={deepPartialPlans} />

<ChoicesField name="plan" label="Plan" options={planOptions} bind:value={plan} />
<ChoicesField name="plans" label="Plans" isMultiple options={planOptions} bind:value={plans} />

<RichChoices name="plan" options={richPlanOptions} bind:value={plan} />
<RichChoices name="plans" isMultiple options={richPlanOptions} bind:value={plans} />

<RichChoicesField name="plan" label="Plan" options={richPlanOptions} bind:value={plan} />
<RichChoicesField name="plans" label="Plans" isMultiple options={richPlanOptions} bind:value={deepPartialPlans} />

<Field inputType="select" name="plan" label="Plan" options={planOptions} bind:value={plan} />
<Field inputType="select" name="plans" label="Plans" multiple options={groupedPlanOptions} bind:value={deepPartialPlans} />
<Field inputType="combobox" name="plans" label="Plans" multiple options={comboboxPlanOptions} bind:value={plans} />
<Field inputType="choices" name="plan" label="Plan" options={planOptions} bind:value={plan} />
<Field inputType="choices" name="plans" label="Plans" isMultiple options={planOptions} bind:value={plans} />
<Field inputType="rich-choices" name="plan" label="Plan" options={richPlanOptions} bind:value={plan} />
<Field inputType="rich-choices" name="plans" label="Plans" isMultiple options={richPlanOptions} bind:value={deepPartialPlans} />

<Field {...bindRemoteField(remoteForm.fields.plan, "select")} label="Plan" options={planOptions} />
<Field {...bindRemoteField(remoteForm.fields.plans, "choices", { multiple: true })} label="Plans" options={planOptions} />
