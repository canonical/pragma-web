<script module lang="ts">
  import { InformationIcon } from "@canonical/svelte-icons";
  import { defineMeta } from "@storybook/addon-svelte-csf";
  import type { Attachment } from "svelte/attachments";
  import Component from "./TooltipEngine.svelte";
  import type { TooltipPreferredDirection } from "./types.js";

  const positionExamples: {
    direction: TooltipPreferredDirection;
    label: string;
  }[] = [
    { direction: "block-start", label: "top" },
    { direction: "block-end", label: "bottom" },
    { direction: { side: "block-start", align: "start" }, label: "top-start" },
    { direction: { side: "block-start", align: "end" }, label: "top-end" },
    { direction: { side: "block-end", align: "start" }, label: "bottom-start" },
    { direction: { side: "block-end", align: "end" }, label: "bottom-end" },
    { direction: "inline-start", label: "inline-start" },
    {
      direction: { side: "inline-start", align: "start" },
      label: "inline-start start",
    },
    {
      direction: { side: "inline-start", align: "end" },
      label: "inline-start end",
    },
    { direction: "inline-end", label: "inline-end" },
    {
      direction: { side: "inline-end", align: "start" },
      label: "inline-end start",
    },
    {
      direction: { side: "inline-end", align: "end" },
      label: "inline-end end",
    },
  ];

  const { Story } = defineMeta({
    title: "Components/Tooltip/TooltipEngine",
    tags: ["autodocs"],
    component: Component,
    args: {
      preferredDirections: ["block-start"],
    },
    parameters: {
      controls: {
        include: [
          "open",
          "preferredDirections",
          "autoFit",
          "closeOnEscape",
          "activateDelay",
          "deactivateDelay",
          "distance",
          "gutter",
          "zIndex",
          "maxWidth",
        ],
      },
    },
    argTypes: {
      trigger: {
        control: false,
      },
      children: {
        control: false,
      },
      icon: {
        control: false,
      },
    },
  });
</script>

<script lang="ts">
  import Button from "../Button/Button.svelte";

  const scrollToCenter: Attachment<HTMLElement> = (el) =>
    el.scrollTo({
      top: el.clientHeight / 2,
      left: el.clientWidth / 2,
      behavior: "instant",
    });
</script>

<Story name="Default">
  {#snippet template({ trigger: _, children: __, ...args })}
    <div style="height: 100vh; display: grid; place-items: center;">
      <Component {...args}>
        {#snippet trigger(triggerProps)}
          <Button {...triggerProps}>Hover or focus me</Button>
        {/snippet}
        Hello there!
      </Component>
    </div>
  {/snippet}
</Story>

<Story name="With icon">
  {#snippet template({ trigger: _, children: __, icon: ___,...args })}
    <div style="height: 100vh; display: grid; place-items: center;">
      <Component {...args}>
        {#snippet icon()}
          <InformationIcon />
        {/snippet}
        {#snippet trigger(triggerProps)}
          <Button {...triggerProps}>Hover or focus me</Button>
        {/snippet}
        Hello there!
      </Component>
    </div>
  {/snippet}
</Story>

<Story name="Multiline">
  {#snippet template({ trigger: _, children: __, icon: ___,...args })}
    <div style="height: 100vh; display: grid; place-items: center;">
      <Component {...args}>
        {#snippet icon()}
          <InformationIcon />
        {/snippet}
        {#snippet trigger(triggerProps)}
          <Button {...triggerProps}>Hover or focus me</Button>
        {/snippet}
        The standard tooltip explains an icon or control, or adds a short clarification that runs across several lines when the content is long.
      </Component>
    </div>
  {/snippet}
</Story>

<Story
  name="With different positions"
  argTypes={{ preferredDirections: { control: false } }}
>
  {#snippet template({ trigger: _, children: __, preferredDirections:___, ...args })}
    <div
      style="padding: 4rem; display: grid; grid-template-columns: repeat(2, 1fr); row-gap: 4rem; place-items: center;"
    >
      {#each positionExamples as example (example.label)}
        <Component preferredDirections={[example.direction]} {...args}>
          {#snippet trigger(triggerProps)}
            <Button {...triggerProps} style="height: 5rem; display: inline-flex; align-items: center; justify-content: center;">{example.label}</Button>
          {/snippet}
          Hello there!
        </Component>
      {/each}
    </div>
  {/snippet}
</Story>

<Story
  name="With auto fit"
  args={{
    preferredDirections: [{ side: "block-end", align: "end" }],
    autoFit: true,
  }}
>
  {#snippet template({ trigger: _, children: __, ...args })}
    <div
      class="placeholder-box"
      style="height: 250px; overflow: auto;"
      {@attach scrollToCenter}
    >
      <div
        style="height: 200%; width: 200%; display: grid; place-items: center; position: relative;"
      >
        <Component {...args}>
          {#snippet trigger(triggerProps)}
            <Button {...triggerProps}>Click me</Button>
          {/snippet}
          And now scroll the container
        </Component>
      </div>
    </div>
  {/snippet}
</Story>

<Story name="Trigger described by helper text and tooltip">
  {#snippet template({ trigger: _, children: __, ...args })}
    <div style="height: 100vh; display: grid; place-items: center;">
      <div style="display: grid; gap: 0.5rem;">
        <label for="email">Work email</label>
        <Component {...args}>
          {#snippet trigger({ "aria-describedby": tooltipId, ...triggerProps })}
            <input
              id="email"
              type="email"
              {...triggerProps}
              aria-describedby={`email-help ${tooltipId}`}
            />
          {/snippet}
          We use your email to contact you about your account.
        </Component>
        <p id="email-help">Use your work email address.</p>
      </div>
    </div>
  {/snippet}
</Story>