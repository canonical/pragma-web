<script lang="ts" module>
  import { defineMeta } from "@storybook/svelte-vite";
  import { expect, userEvent, within } from "storybook/test";
  import type { ComponentProps } from "svelte";
  import { withAppScope } from "../storybook/decorators.js";
  import {
    arabicCode,
    frenchCode,
    ownWordsCode,
    standaloneCode,
    switchedCode,
  } from "../storybook/messages/messagesCode.js";
  import WordedMachines from "../storybook/messages/WordedMachines.svelte";

  /**
   * Every word a part says comes from the messages its root was given, over
   * the English record; the names of the data come from the labels.
   */
  const { Story } = defineMeta({
    title: "Documentation/Messages and internationalization",
    tags: ["!autodocs", "experimental"],
    component: WordedMachines,
    decorators: [withAppScope],
    argTypes: { words: { control: false } },
  });

  type Play = NonNullable<ComponentProps<typeof Story>["play"]>;

  const playPartialOverride: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText("No machine matches this search."),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("searchbox", { name: "Find a machine" }),
    ).toBeInTheDocument();
  };

  const playFrenchLocale: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("searchbox", { name: "Rechercher" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("checkbox", {
        name: "Sélectionner toutes les machines affichées",
      }),
    ).toBeInTheDocument();
  };

  const playStandaloneParts: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("navigation", { name: "Pagination" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Page suivante" }),
    ).toBeInTheDocument();
  };

  const playArabicLocale: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const table = await canvas.findByRole("table", { name: "الأجهزة" });
    await expect(getComputedStyle(table).direction).toBe("rtl");
    const [header] = await canvas.findAllByRole("rowheader");
    await expect(header).toBeInstanceOf(HTMLElement);
    const next = header?.nextElementSibling;
    await expect(next).toBeInstanceOf(HTMLElement);
    const box = header?.getBoundingClientRect();
    await expect(box?.width).toBeGreaterThan(0);
    await expect(box?.left).toBeGreaterThan(
      next?.getBoundingClientRect().left ?? Number.POSITIVE_INFINITY,
    );
    await expect(
      canvas.queryByRole("group", { name: "إجراءات التحديد" }),
    ).toBeNull();
    const boxes = canvas.getAllByRole("checkbox", { name: /^تحديد \u2068/ });
    const formatCount = (value: number): string =>
      new Intl.NumberFormat("ar").format(value);
    const expectSaid = async (text: string): Promise<void> => {
      await expect(await canvas.findByText(text)).toBeInTheDocument();
    };
    const pick = async (from: number, to: number): Promise<void> => {
      for (const box of boxes.slice(from, to)) {
        await userEvent.click(box);
      }
    };
    await pick(0, 1);
    await expectSaid("تم تحديد جهاز واحد");
    await pick(1, 2);
    await expectSaid("تم تحديد جهازان");
    await pick(2, 3);
    await expectSaid(`تم تحديد ${formatCount(3)} أجهزة`);
    await pick(3, 11);
    await expectSaid(`تم تحديد ${formatCount(11)} جهازًا`);
    await userEvent.click(
      canvas.getByRole("checkbox", { name: "تحديد كل الأجهزة المعروضة" }),
    );
    await expectSaid(`تم تحديد ${formatCount(100)} جهاز`);
  };

  const playSwitchingLocale: Play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("checkbox", {
        name: "Select all displayed machines",
      }),
    ).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Français" }));
    await expect(
      await canvas.findByRole("checkbox", {
        name: "Sélectionner toutes les machines affichées",
      }),
    ).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "العربية" }));
    const table = await canvas.findByRole("table", { name: "الأجهزة" });
    await expect(table.closest("[dir]")).toHaveAttribute("dir", "rtl");
  };
</script>

<!-- A partial set: three messages reworded, every other one in English. -->
<Story name="Partial override" exportName="PartialOverride" play={playPartialOverride} parameters={ownWordsCode}>
  {#snippet template()}<WordedMachines words="own" />{/snippet}
</Story>

<!-- A whole French record. The region is marked `lang="fr"`, the field labels and the column headings are the application's own French, and every word the parts say comes from the record. -->
<Story name="French locale" exportName="FrenchLocale" play={playFrenchLocale} parameters={frenchCode}>
  {#snippet template()}<WordedMachines words="french" />{/snippet}
</Story>

<!-- A part given a provider is its own root, so each takes `messages` itself. -->
<Story name="Standalone parts" exportName="StandaloneParts" play={playStandaloneParts} parameters={standaloneCode}>
  {#snippet template()}<WordedMachines words="standalone" />{/snippet}
</Story>

<!-- A whole Arabic record, right to left. The region is marked `lang="ar"` and `dir="rtl"`, so the layout mirrors: the row header, the host, is the first column at the inline start, on the right. Counts take the noun's form for each of Arabic's six plural categories, and numbers are written as Arabic writes them. Illustrative: no Arabic speaker has reviewed the words yet. -->
<Story name="Arabic locale" exportName="ArabicLocale" play={playArabicLocale} parameters={arabicCode}>
  {#snippet template()}<WordedMachines words="arabic" />{/snippet}
</Story>

<!-- One composition, three locales: the story picks the messages and the labels for the active locale, and the region takes its direction from it. The locale is held by the story, not written to the page's `<html>`. -->
<Story name="Switching locale" exportName="SwitchingLocale" play={playSwitchingLocale} parameters={switchedCode}>
  {#snippet template()}<WordedMachines words="switched" />{/snippet}
</Story>
