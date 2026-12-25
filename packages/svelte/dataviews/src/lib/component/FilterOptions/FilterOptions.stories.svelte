<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, within } from "storybook/test";
  import type { ComponentProps } from "svelte";
  import { STATUSES } from "../../../storybook/blocks/constants.js";
  import {
    excludedCode,
    inertCode,
    linksCode,
    rightToLeftCode,
    spellStatusWords,
    tagWordsCode,
  } from "../../../storybook/blocks/filterOptionsCode.js";
  import StatusWords from "../../../storybook/blocks/StatusWords.svelte";
  import showBlockCode from "../../../storybook/blocks/showBlockCode.js";
  import TagWords from "../../../storybook/blocks/TagWords.svelte";
  import {
    withAppScope,
    withRightToLeft,
  } from "../../../storybook/decorators.js";
  import dropControls from "../../../storybook/dropControls.js";
  import ServerDrawing from "../../../storybook/ServerDrawing.svelte";
  import FilterOptionsRoot from "./FilterOptions.svelte";
  import { FilterOptions } from "./index.js";

  /**
   * One filter's values as words, beside its name, for a filter of few
   * values. Each word is a link where it has an address, so it works before
   * scripts run; the word that applies is marked current.
   */
  const { Story } = defineMeta({
    title: "components/FilterOptions",
    tags: ["experimental"],
    component: FilterOptionsRoot,
    decorators: [withAppScope],
    // Each story's host holds the words' state, which no input reaches.
    argTypes: dropControls(
      "label",
      "options",
      "multiple",
      "condition",
      "appliedLabel",
    ),
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  const playSingle: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const ready = canvas.getByRole("button", { name: /^ready\s?,\s?4$/ });
    await userEvent.click(ready);
    await expect(ready).toHaveAttribute("aria-current", "true");
    await expect(
      canvas.getByRole("button", { name: "All" }),
    ).not.toHaveAttribute("aria-current");
  };

  const playMultiple: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "ex-ssd" }));
    await expect(
      canvas.getByRole("button", { name: "ex-gpu" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      canvas.getByRole("button", { name: "ex-ssd" }),
    ).toHaveAttribute("aria-pressed", "true");
  };

  const playInert: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryAllByRole("button")).toHaveLength(0);
    await expect(canvas.queryAllByRole("link")).toHaveLength(0);
  };

  const playExcluded: Play = async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("group", { name: "Status, none of 1" }),
    ).toBeInTheDocument();
  };

  const links = [
    { value: "All", label: "All", current: false, href: "?" },
    ...STATUSES.map(({ value, count }) => ({
      value,
      label: value,
      count,
      current: value === "deployed",
      href: `?status=${value}`,
    })),
  ];

  const excluded = [
    { value: "", label: "All", current: false, onselect: () => undefined },
    ...STATUSES.map(({ value }) => ({
      value,
      label: value,
      current: false,
      ...(value === "broken" ? { excludedLabel: `${value}, excluded` } : {}),
      onselect: () => undefined,
    })),
  ];
</script>

<!-- One value at a time: choosing a word makes it current, and "All" clears the filter. Each count follows its word. -->
<Story name="Single" play={playSingle} parameters={showBlockCode(spellStatusWords(null))}>
  {#snippet template()}<StatusWords />{/snippet}
</Story>

<!-- Several values at once: each word toggles, and says it is pressed. -->
<Story name="Multiple" play={playMultiple} parameters={showBlockCode(tagWordsCode)}>
  {#snippet template()}<TagWords />{/snippet}
</Story>

<!-- The current word stands out by weight as well as colour. -->
<Story name="Current" parameters={showBlockCode(spellStatusWords("deployed"))}>
  {#snippet template()}<StatusWords initial="deployed" />{/snippet}
</Story>

<!-- With an address, each word is a link to the query with its condition set or removed, so it works before scripts run. -->
<Story name="Links" parameters={showBlockCode(linksCode)}>
  {#snippet template()}<FilterOptions label="Status" options={links} />{/snippet}
</Story>

<!-- Before scripts run, with no address to lead to: the words are text, the current one still marked, and they work once scripts run. -->
<Story name="Inert" play={playInert} parameters={showBlockCode(inertCode)}>
  {#snippet template()}<ServerDrawing page={StatusWords} props={{ initial: "ready" }} />{/snippet}
</Story>

<!-- While an exclusion applies, the name carries its words, "none of 1", and the exclusion mark, and the excluded value shows the mark too. -->
<Story name="Excluded" play={playExcluded} parameters={showBlockCode(excludedCode)}>
  {#snippet template()}<FilterOptions label="Status" condition="exclusion" appliedLabel="none of 1" options={excluded} />{/snippet}
</Story>

<!-- Right to left, the names stand on the right and the words wrap leftward. -->
<Story name="Right to left" exportName="RightToLeft" decorators={[withRightToLeft]} parameters={showBlockCode(rightToLeftCode)}>
  {#snippet template()}<FilterOptions.Grid><StatusWords initial="deployed" /><TagWords /></FilterOptions.Grid>{/snippet}
</Story>
