import type {
  DataViewsLabels,
  DataViewsMessages,
} from "@canonical/dataviews-core";
import { resolveMessages } from "@canonical/dataviews-core/bindings";
import {
  ar,
  buildMachines,
  createMachineSource,
  fr,
  machineCollection,
  readHostName,
} from "@canonical/dataviews-core/testing";
import {
  createLocaleSource,
  getDirection,
  type Translations,
} from "@canonical/i18n-core";
import { I18nProvider, useLocale, useLocalized } from "@canonical/i18n-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactElement, useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { createColumns } from "../lib/pattern/DataViews/common/renderers/DataTable/index.js";
import {
  DataViewsActionBar,
  DataViewsFilters,
  DataViewsPagination,
  DataViewsSearch,
  DataViewsTable,
} from "../lib/pattern/DataViews/index.js";
import Component from "../lib/pattern/DataViews/Provider.js";
import { withAppScope } from "../storybook/decorators/index.js";
import {
  showConsumerCode,
  useMachineProvider,
} from "../storybook/machines/index.js";

const meta = {
  title: "Documentation/Messages and internationalization",
  component: Component,
  decorators: [withAppScope],
  // The page on messages is this entry's documentation.
  tags: ["!autodocs", "experimental"],
  argTypes: {
    provider: { control: false },
    messages: { control: false },
  },
} satisfies Meta<typeof Component>;

export default meta;
type Story = StoryObj<typeof Component>;

/**
 * A few messages reworded for a product, at module scope so their identity
 * stays the same. The rest stay English.
 */
const OWN_WORDS: Partial<DataViewsMessages> = {
  search: "Find a machine",
  statusNoResults: () => "No machine matches this search.",
  pageCount: (pages) => `of ${pages} ${pages === 1 ? "screen" : "screens"}`,
};

/** Each column headed by its field's label. */
const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", sortable: true },
    { field: "status" },
    { field: "cores" },
  ],
});

/**
 * The machines' names in French: data, not messages. The noun is feminine,
 * so the French record agrees with it.
 */
const FRENCH_LABELS: DataViewsLabels<typeof machineCollection.schema.fields> = {
  noun: { singular: "machine", plural: "machines", gender: "feminine" },
  fields: { name: "Hôte", status: "État", cores: "Cœurs" },
  options: {
    status: { running: "En marche", failed: "En panne", pending: "En attente" },
  },
};

/** The locales the switch offers, Arabic right to left. */
const LOCALE_CONFIG = {
  locales: ["en", "fr", "ar"],
  defaultLocale: "en",
  rtlLocales: ["ar"],
} as const;

/** A hundred machines, so a page can hold every Arabic plural category. */
const createHundredMachines = () =>
  createMachineSource({ rows: buildMachines(100) });

/** The forms "machine" takes in Arabic, one per plural category. */
const ARABIC_FORMS: Readonly<Record<Intl.LDMLPluralRule, string>> = {
  zero: "جهاز",
  one: "جهاز واحد",
  two: "جهازان",
  few: "أجهزة",
  many: "جهازًا",
  other: "جهاز",
};

/** Arabic plural categories, which choose each form. */
const ARABIC_PLURALS = new Intl.PluralRules("ar");

/**
 * The machines' names in Arabic. The noun gives a form for every one of
 * Arabic's six plural categories. Illustrative: no Arabic speaker has
 * reviewed these words yet.
 */
const ARABIC_LABELS: DataViewsLabels<typeof machineCollection.schema.fields> = {
  noun: {
    singular: "جهاز",
    plural: "أجهزة",
    gender: "masculine",
    counted: (value) => ARABIC_FORMS[ARABIC_PLURALS.select(value)],
  },
  fields: { name: "المضيف", status: "الحالة", cores: "الأنوية" },
  options: {
    status: { running: "قيد التشغيل", failed: "معطّل", pending: "قيد الانتظار" },
  },
};

/** The columns of the locale stories, the host heading each row. */
const headedColumns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", sortable: true, rowHeader: true },
    { field: "status" },
    { field: "cores" },
  ],
});

/** The columns, as the stories' code declares them. */
const columnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", sortable: true },
    { field: "status" },
    { field: "cores" },
  ],
});`;

/** The columns of the locale stories, as their code declares them. */
const headedColumnsCode = `const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", sortable: true, rowHeader: true },
    { field: "status" },
    { field: "cores" },
  ],
});`;

/** The machines' names in French, as the stories' code declares them. */
const frenchLabelsCode = `// The machines' names in French: data, not messages.
const FRENCH_LABELS: DataViewsLabels<typeof machineCollection.schema.fields> = {
  noun: { singular: "machine", plural: "machines", gender: "feminine" },
  fields: { name: "Hôte", status: "État", cores: "Cœurs" },
  options: {
    status: { running: "En marche", failed: "En panne", pending: "En attente" },
  },
};`;

/** The machines' names in Arabic, as the story's code declares them. */
const arabicLabelsCode = `// The forms "machine" takes in Arabic, one per plural category.
const ARABIC_FORMS: Readonly<Record<Intl.LDMLPluralRule, string>> = {
  zero: "جهاز",
  one: "جهاز واحد",
  two: "جهازان",
  few: "أجهزة",
  many: "جهازًا",
  other: "جهاز",
};

const ARABIC_PLURALS = new Intl.PluralRules("ar");

// The machines' names in Arabic: data, not messages.
const ARABIC_LABELS: DataViewsLabels<typeof machineCollection.schema.fields> = {
  noun: {
    singular: "جهاز",
    plural: "أجهزة",
    gender: "masculine",
    counted: (value) => ARABIC_FORMS[ARABIC_PLURALS.select(value)],
  },
  fields: { name: "المضيف", status: "الحالة", cores: "الأنوية" },
  options: {
    status: { running: "قيد التشغيل", failed: "معطّل", pending: "قيد الانتظار" },
  },
};`;

/** A partial set: three messages reworded, every other one in English. */
export const PartialOverride: Story = {
  name: "Partial override",
  parameters: showConsumerCode({
    parts: ["DataViews", "createColumns"],
    coreTypes: ["DataViewsMessages"],
    declarations: `// At module scope, so the record keeps one identity. The rest stay English.
const OWN_WORDS: Partial<DataViewsMessages> = {
  search: "Find a machine",
  statusNoResults: () => "No machine matches this search.",
  pageCount: (pages) => \`of \${pages} \${pages === 1 ? "screen" : "screens"}\`,
};

${columnsCode}`,
    query: "q=nothing&page=1&size=5",
    render: `<DataViews provider={provider} messages={OWN_WORDS}>
  <DataViewsSearch />
  <DataViewsTable columns={columns} label="Machines" />
  <DataViewsPagination sizes={[5, 10]} />
</DataViews>`,
  }),
  render: function RenderPartialOverride(): ReactElement {
    const provider = useMachineProvider({ query: "q=nothing&page=1&size=5" });
    return (
      <Component provider={provider} messages={OWN_WORDS}>
        <DataViewsSearch />
        <DataViewsTable columns={columns} label="Machines" />
        <DataViewsPagination sizes={[5, 10]} />
      </Component>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByText("No machine matches this search."),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("searchbox", { name: "Find a machine" }),
    ).toBeInTheDocument();
  },
};

/**
 * A whole French record. The region is marked `lang="fr"`, the field labels
 * and the column headings are the application's own French, and every word
 * the parts say comes from the record.
 */
export const FrenchLocale: Story = {
  name: "French locale",
  parameters: showConsumerCode({
    parts: ["DataViews", "createColumns"],
    coreTypes: ["DataViewsLabels"],
    imports: `// A whole record: every message in French.
import { FRENCH } from "./messages.fr.js";
import { type Machine, machineCollection, machines } from "./machines.js";`,
    declarations: `${frenchLabelsCode}

${columnsCode}

const nameMachine = (machine: Machine) => machine.name;`,
    query: "page=1&size=5",
    render: `<div lang="fr">
  <DataViews provider={provider} messages={FRENCH} labels={FRENCH_LABELS}>
    <DataViewsSearch />
    <DataViewsFilters />
    <DataViewsTable
      columns={columns}
      label="Machines"
      selectable
      getRowLabel={nameMachine}
    />
    <DataViewsPagination sizes={[5, 10]} />
    <DataViewsActionBar />
  </DataViews>
</div>`,
  }),
  render: function RenderFrenchLocale(): ReactElement {
    const provider = useMachineProvider({ query: "page=1&size=5" });
    return (
      <div lang="fr">
        <Component provider={provider} messages={fr} labels={FRENCH_LABELS}>
          <DataViewsSearch />
          <DataViewsFilters />
          <DataViewsTable
            columns={columns}
            label="Machines"
            selectable
            getRowLabel={readHostName}
          />
          <DataViewsPagination sizes={[5, 10]} />
          <DataViewsActionBar />
        </Component>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("searchbox", { name: "Rechercher" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("checkbox", {
        name: "Sélectionner toutes les machines affichées",
      }),
    ).toBeInTheDocument();
  },
};

/** A part given a provider is its own root, so each takes `messages` itself. */
export const StandaloneParts: Story = {
  name: "Standalone parts",
  parameters: showConsumerCode({
    parts: ["createColumns"],
    coreTypes: ["DataViewsLabels"],
    imports: `// A whole record: every message in French.
import { FRENCH } from "./messages.fr.js";
import { machineCollection, machines } from "./machines.js";`,
    declarations: `${frenchLabelsCode}

${columnsCode}`,
    query: "page=1&size=5",
    render: `<div lang="fr">
  <DataViewsTable
    provider={provider}
    columns={columns}
    label="Machines"
    messages={FRENCH}
    labels={FRENCH_LABELS}
  />
  <DataViewsPagination
    provider={provider}
    sizes={[5, 10]}
    messages={FRENCH}
    labels={FRENCH_LABELS}
  />
</div>`,
  }),
  render: function RenderStandaloneParts(): ReactElement {
    const provider = useMachineProvider({ query: "page=1&size=5" });
    return (
      <div lang="fr">
        <DataViewsTable
          provider={provider}
          columns={columns}
          label="Machines"
          messages={fr}
          labels={FRENCH_LABELS}
        />
        <DataViewsPagination
          provider={provider}
          sizes={[5, 10]}
          messages={fr}
          labels={FRENCH_LABELS}
        />
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      await canvas.findByRole("navigation", { name: "Pagination" }),
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: "Page suivante" }),
    ).toBeInTheDocument();
  },
};

/**
 * A whole Arabic record, right to left. The region is marked `lang="ar"`
 * and `dir="rtl"`, so the layout mirrors: the row header, the host, is the
 * first column at the inline start, on the right. Counts take the noun's
 * form for each of Arabic's six plural categories, and numbers are written
 * as Arabic writes them. Illustrative: no Arabic speaker has reviewed the
 * words yet.
 */
export const ArabicLocale: Story = {
  name: "Arabic locale",
  parameters: showConsumerCode({
    parts: ["DataViews", "createColumns"],
    coreTypes: ["DataViewsLabels"],
    imports: `// A whole record: every message in Arabic.
import { ARABIC } from "./messages.ar.js";
import { machineCollection, machines } from "./machines.js";`,
    declarations: `${arabicLabelsCode}

${headedColumnsCode}`,
    query: "page=1&size=100",
    render: `<div lang="ar" dir="rtl">
  <DataViews provider={provider} messages={ARABIC} labels={ARABIC_LABELS}>
    <DataViewsSearch />
    <DataViewsTable columns={columns} label="الأجهزة" selectable />
    <DataViewsPagination sizes={[5, 100]} />
    <DataViewsActionBar />
  </DataViews>
</div>`,
  }),
  render: function RenderArabicLocale(): ReactElement {
    const provider = useMachineProvider({
      source: createHundredMachines,
      query: "page=1&size=100",
    });
    return (
      <div lang="ar" dir={getDirection(LOCALE_CONFIG, "ar")}>
        <Component provider={provider} messages={ar} labels={ARABIC_LABELS}>
          <DataViewsSearch />
          <DataViewsTable columns={headedColumns} label="الأجهزة" selectable />
          <DataViewsPagination sizes={[5, 100]} />
          <DataViewsActionBar />
        </Component>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const table = await canvas.findByRole("table", { name: "الأجهزة" });
    await expect(getComputedStyle(table).direction).toBe("rtl");
    // Mirrored: the row header sits at the inline start, on the right of
    // the cell after it.
    const [header] = await canvas.findAllByRole("rowheader");
    await expect(header).toBeInstanceOf(HTMLElement);
    const next = header?.nextElementSibling;
    await expect(next).toBeInstanceOf(HTMLElement);
    const box = header?.getBoundingClientRect();
    await expect(box?.width).toBeGreaterThan(0);
    await expect(box?.left).toBeGreaterThan(
      next?.getBoundingClientRect().left ?? Number.POSITIVE_INFINITY,
    );
    // Nothing selected: the bar says nothing, so no count of zero shows.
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
  },
};

/** The messages of the locale switch, one record per locale. */
const LOCALE_MESSAGES: Translations<DataViewsMessages, "en" | "fr" | "ar"> = {
  en: resolveMessages(),
  fr,
  ar,
};

/** The machines' names, one set per locale. */
const LOCALE_LABELS: Translations<
  DataViewsLabels<typeof machineCollection.schema.fields>,
  "en" | "fr" | "ar"
> = { en: {}, fr: FRENCH_LABELS, ar: ARABIC_LABELS };

/** The names the story gives its own regions, one set per locale. */
const LOCALE_NAMES: Translations<
  { readonly table: string; readonly language: string },
  "en" | "fr" | "ar"
> = {
  en: { table: "Machines", language: "Language" },
  fr: { table: "Machines", language: "Langue" },
  ar: { table: "الأجهزة", language: "اللغة" },
};

/** The locales the switch offers, each named in its own language. */
const LOCALES = [
  { locale: "en", name: "English" },
  { locale: "fr", name: "Français" },
  { locale: "ar", name: "العربية" },
] as const;

/** The composition in the active locale, with a switch between locales. */
function LocalizedMachines(): ReactElement {
  const provider = useMachineProvider({ query: "page=1&size=5" });
  const { locale, direction, setLocale } = useLocale();
  const messages = useLocalized(LOCALE_MESSAGES);
  const labels = useLocalized(LOCALE_LABELS);
  const own = useLocalized(LOCALE_NAMES);
  return (
    <div lang={locale} dir={direction}>
      <fieldset aria-label={own.language}>
        {LOCALES.map((option) => (
          <button
            key={option.locale}
            type="button"
            lang={option.locale}
            aria-pressed={locale === option.locale}
            onClick={() => setLocale(option.locale)}
          >
            {option.name}
          </button>
        ))}
      </fieldset>
      <Component provider={provider} messages={messages} labels={labels}>
        <DataViewsSearch />
        <DataViewsTable columns={headedColumns} label={own.table} selectable />
        <DataViewsPagination sizes={[5, 10]} />
      </Component>
    </div>
  );
}

/**
 * One composition, three locales: `useLocalized` picks the messages and the
 * labels for the active locale, and the region takes its direction from it.
 * The locale is held by the story, not written to the page's `<html>`.
 */
export const SwitchingLocale: Story = {
  name: "Switching locale",
  parameters: showConsumerCode({
    parts: ["DataViews", "createColumns"],
    coreTypes: ["DataViewsProvider"],
    imports: `import { I18nProvider, useLocale, useLocalized } from "@canonical/i18n-react";
// One record of messages, and one set of labels and names, per locale.
import { LABELS, MESSAGES, NAMES } from "./locales.js";
import { type Machine, machineCollection, machines } from "./machines.js";`,
    declarations: `const LOCALE_CONFIG = {
  locales: ["en", "fr", "ar"],
  defaultLocale: "en",
  rtlLocales: ["ar"],
} as const;

// Each locale, named in its own language.
const LOCALES = [
  { locale: "en", name: "English" },
  { locale: "fr", name: "Français" },
  { locale: "ar", name: "العربية" },
] as const;

${headedColumnsCode}

// The collection in the active locale, with a switch between locales.
function LocalizedMachines({
  provider,
}: {
  readonly provider: DataViewsProvider<
    typeof machineCollection.schema.fields,
    Machine
  >;
}) {
  const { locale, direction, setLocale } = useLocale();
  const messages = useLocalized(MESSAGES);
  const labels = useLocalized(LABELS);
  const names = useLocalized(NAMES);
  return (
    <div lang={locale} dir={direction}>
      <fieldset aria-label={names.language}>
        {LOCALES.map((option) => (
          <button
            key={option.locale}
            type="button"
            lang={option.locale}
            aria-pressed={locale === option.locale}
            onClick={() => setLocale(option.locale)}
          >
            {option.name}
          </button>
        ))}
      </fieldset>
      <DataViews provider={provider} messages={messages} labels={labels}>
        <DataViewsSearch />
        <DataViewsTable columns={columns} label={names.table} selectable />
        <DataViewsPagination sizes={[5, 10]} />
      </DataViews>
    </div>
  );
}`,
    query: "page=1&size=5",
    render: `<I18nProvider config={LOCALE_CONFIG}>
  <LocalizedMachines provider={provider} />
</I18nProvider>`,
  }),
  render: function RenderSwitchingLocale(): ReactElement {
    const [source] = useState(() =>
      createLocaleSource(LOCALE_CONFIG, { persist: false, reflect: false }),
    );
    return (
      <I18nProvider config={LOCALE_CONFIG} source={source}>
        <LocalizedMachines />
      </I18nProvider>
    );
  },
  play: async ({ canvasElement }) => {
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
  },
};
