/*
 * Past the size a file usually keeps: the stories of the messages are the twins
 * of those React keeps in one file under the same title, in the same order, so
 * the two are read side by side, and they share this file's words, labels and
 * columns in each language.
 */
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
import type { Meta, StoryObj } from "@storybook/web-components-vite";
import { html } from "lit";
import { useMemo, useState } from "storybook/preview-api";
import { expect, userEvent } from "storybook/test";
import type { DataViewsProps } from "../index.js";
import { createColumns } from "../index.js";
import "../lib/elements/DataViews/index.js";
import "../lib/elements/DataViewsActionBar/index.js";
import "../lib/elements/DataViewsFilters/index.js";
import "../lib/elements/DataViewsPagination/index.js";
import "../lib/elements/DataViewsSearch/index.js";
import "../lib/elements/DataViewsTable/index.js";
import { withAppScope } from "../storybook/decorators/index.js";
import {
  queryDeep,
  showCode,
  useStoryProvider,
  withoutControls,
} from "../storybook/index.js";

const meta = {
  title: "Documentation/Messages and internationalization",
  component: "ds-data-views",
  decorators: [withAppScope],
  // The page on messages is this entry's documentation.
  tags: ["!autodocs", "experimental"],
  argTypes: {
    provider: {
      control: false,
      type: { name: "other", value: "DataViewsProvider", required: true },
    },
    ...withoutControls("labels", "default-slot"),
    messages: { control: false },
  },
} satisfies Meta<DataViewsProps>;

export default meta;
type Story = StoryObj;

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
  parameters: showCode({
    core: ["type DataViewsMessages"],
    elements: [
      "DataViews",
      "DataViewsPagination",
      "DataViewsSearch",
      "DataViewsTable",
    ],
    declarations: `// At module scope, so the record keeps one identity. The rest stay English.
const OWN_WORDS: Partial<DataViewsMessages> = {
  search: "Find a machine",
  statusNoResults: () => "No machine matches this search.",
  pageCount: (pages) => \`of \${pages} \${pages === 1 ? "screen" : "screens"}\`,
};

${columnsCode}`,
    query: "q=nothing&page=1&size=5",
    render: `<ds-data-views .provider=\${provider} .messages=\${OWN_WORDS}>
  <ds-data-views-search></ds-data-views-search>
  <ds-data-views-table .columns=\${columns} label="Machines"></ds-data-views-table>
  <ds-data-views-pagination .sizes=\${[5, 10]}></ds-data-views-pagination>
</ds-data-views>`,
  }),
  render: () =>
    html`<ds-data-views
      .provider=${useStoryProvider({ query: "q=nothing&page=1&size=5" })}
      .messages=${OWN_WORDS}
      ><ds-data-views-search></ds-data-views-search
      ><ds-data-views-table
        label="Machines"
        .columns=${columns}
      ></ds-data-views-table
      ><ds-data-views-pagination .sizes=${[5, 10]}></ds-data-views-pagination
    ></ds-data-views>`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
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
  parameters: showCode({
    core: ["type DataViewsLabels"],
    imports: [
      "// A whole record: every message in French.",
      'import { FRENCH } from "./messages.fr.js";',
    ],
    elements: [
      "DataViews",
      "DataViewsActionBar",
      "DataViewsFilters",
      "DataViewsPagination",
      "DataViewsSearch",
      "DataViewsTable",
    ],
    declarations: `${frenchLabelsCode}

${columnsCode}

const nameMachine = (machine: Machine) => machine.name;`,
    query: "page=1&size=5",
    render: `<div lang="fr">
  <ds-data-views
    .provider=\${provider}
    .messages=\${FRENCH}
    .labels=\${FRENCH_LABELS}
  >
    <ds-data-views-search></ds-data-views-search>
    <ds-data-views-filters></ds-data-views-filters>
    <ds-data-views-table
      label="Machines"
      selectable
      .columns=\${columns}
      .getRowLabel=\${nameMachine}
    ></ds-data-views-table>
    <ds-data-views-pagination .sizes=\${[5, 10]}></ds-data-views-pagination>
    <ds-data-views-action-bar></ds-data-views-action-bar>
  </ds-data-views>
</div>`,
  }),
  render: () =>
    html`<div lang="fr"
      ><ds-data-views
        .provider=${useStoryProvider({ query: "page=1&size=5" })}
        .messages=${fr}
        .labels=${FRENCH_LABELS}
        ><ds-data-views-search></ds-data-views-search
        ><ds-data-views-filters></ds-data-views-filters
        ><ds-data-views-table
          label="Machines"
          selectable
          .columns=${columns}
          .getRowLabel=${readHostName}
        ></ds-data-views-table
        ><ds-data-views-pagination .sizes=${[5, 10]}></ds-data-views-pagination
        ><ds-data-views-action-bar></ds-data-views-action-bar
      ></ds-data-views
    ></div>`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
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
  parameters: showCode({
    core: ["type DataViewsLabels"],
    imports: [
      "// A whole record: every message in French.",
      'import { FRENCH } from "./messages.fr.js";',
    ],
    elements: ["DataViewsPagination", "DataViewsTable"],
    declarations: `${frenchLabelsCode}

${columnsCode}`,
    query: "page=1&size=5",
    render: `<div lang="fr">
  <ds-data-views-table
    label="Machines"
    .provider=\${provider}
    .columns=\${columns}
    .messages=\${FRENCH}
    .labels=\${FRENCH_LABELS}
  ></ds-data-views-table>
  <ds-data-views-pagination
    .provider=\${provider}
    .sizes=\${[5, 10]}
    .messages=\${FRENCH}
    .labels=\${FRENCH_LABELS}
  ></ds-data-views-pagination>
</div>`,
  }),
  render: () => {
    const provider = useStoryProvider({ query: "page=1&size=5" });
    return html`<div lang="fr"
      ><ds-data-views-table
        label="Machines"
        .provider=${provider}
        .columns=${columns}
        .messages=${fr}
        .labels=${FRENCH_LABELS}
      ></ds-data-views-table
      ><ds-data-views-pagination
        .provider=${provider}
        .sizes=${[5, 10]}
        .messages=${fr}
        .labels=${FRENCH_LABELS}
      ></ds-data-views-pagination
    ></div>`;
  },
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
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
  parameters: showCode({
    core: ["type DataViewsLabels"],
    imports: [
      "// A whole record: every message in Arabic.",
      'import { ARABIC } from "./messages.ar.js";',
    ],
    elements: [
      "DataViews",
      "DataViewsActionBar",
      "DataViewsPagination",
      "DataViewsSearch",
      "DataViewsTable",
    ],
    declarations: `${arabicLabelsCode}

${headedColumnsCode}`,
    query: "page=1&size=100",
    render: `<div lang="ar" dir="rtl">
  <ds-data-views
    .provider=\${provider}
    .messages=\${ARABIC}
    .labels=\${ARABIC_LABELS}
  >
    <ds-data-views-search></ds-data-views-search>
    <ds-data-views-table
      label="الأجهزة"
      selectable
      .columns=\${columns}
    ></ds-data-views-table>
    <ds-data-views-pagination .sizes=\${[5, 100]}></ds-data-views-pagination>
    <ds-data-views-action-bar></ds-data-views-action-bar>
  </ds-data-views>
</div>`,
  }),
  render: () =>
    html`<div lang="ar" dir=${getDirection(LOCALE_CONFIG, "ar")}
      ><ds-data-views
        .provider=${useStoryProvider({
          source: createHundredMachines,
          query: "page=1&size=100",
        })}
        .messages=${ar}
        .labels=${ARABIC_LABELS}
        ><ds-data-views-search></ds-data-views-search
        ><ds-data-views-table
          label="الأجهزة"
          selectable
          .columns=${headedColumns}
        ></ds-data-views-table
        ><ds-data-views-pagination .sizes=${[5, 100]}></ds-data-views-pagination
        ><ds-data-views-action-bar></ds-data-views-action-bar
      ></ds-data-views
    ></div>`,
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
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
      for (const one of boxes.slice(from, to)) {
        await userEvent.click(one);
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

type StoryLocale = (typeof LOCALE_CONFIG.locales)[number];

/** The messages of the locale switch, one record per locale. */
const LOCALE_MESSAGES: Translations<DataViewsMessages, StoryLocale> = {
  en: resolveMessages(),
  fr,
  ar,
};

/** The machines' names, one set per locale. */
const LOCALE_LABELS: Translations<
  DataViewsLabels<typeof machineCollection.schema.fields>,
  StoryLocale
> = { en: {}, fr: FRENCH_LABELS, ar: ARABIC_LABELS };

/** The names the story gives its own regions, one set per locale. */
const LOCALE_NAMES: Translations<
  { readonly table: string; readonly language: string },
  StoryLocale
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

/**
 * One composition, three locales: the story picks the messages and the
 * labels for the active locale, and the region takes its direction from it.
 * The locale is held by the story, not written to the page's `<html>`.
 */
export const SwitchingLocale: Story = {
  name: "Switching locale",
  parameters: showCode({
    core: ["type AnyDataViewsProvider"],
    lit: ["LitElement"],
    imports: [
      'import { createLocaleSource } from "@canonical/i18n-core";',
      "// One record of messages, and one set of labels and names, per locale.",
      'import { type AppLocale, LABELS, MESSAGES, NAMES } from "./locales.js";',
    ],
    elements: [
      "DataViews",
      "DataViewsPagination",
      "DataViewsSearch",
      "DataViewsTable",
    ],
    declarations: `// The active locale. Its tags are those of the configuration.
const locales = createLocaleSource(
  { locales: ["en", "fr", "ar"], defaultLocale: "en", rtlLocales: ["ar"] },
  { persist: false, reflect: false },
);

// Each locale, named in its own language.
const LOCALES = [
  { locale: "en", name: "English" },
  { locale: "fr", name: "Français" },
  { locale: "ar", name: "العربية" },
] as const;

${headedColumnsCode}

// The collection in the active locale, with a switch between locales.
class LocalizedMachines extends LitElement {
  static override readonly properties = { provider: { attribute: false } };
  declare provider: AnyDataViewsProvider | undefined;
  private stop: (() => void) | undefined;

  override connectedCallback(): void {
    super.connectedCallback();
    this.stop = locales.subscribe(() => this.requestUpdate());
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.stop?.();
  }

  protected override render() {
    const active = locales.get() as AppLocale;
    const names = NAMES[active];
    return html\`<div lang=\${active} dir=\${locales.direction}>
      <fieldset aria-label=\${names.language}>
        \${LOCALES.map(
          ({ locale, name }) =>
            html\`<button
              type="button"
              lang=\${locale}
              aria-pressed=\${String(active === locale)}
              @click=\${() => locales.set(locale)}
            >
              \${name}
            </button>\`,
        )}
      </fieldset>
      <ds-data-views
        .provider=\${this.provider}
        .messages=\${MESSAGES[active]}
        .labels=\${LABELS[active]}
      >
        <ds-data-views-search></ds-data-views-search>
        <ds-data-views-table
          label=\${names.table}
          selectable
          .columns=\${columns}
        ></ds-data-views-table>
        <ds-data-views-pagination .sizes=\${[5, 10]}></ds-data-views-pagination>
      </ds-data-views>
    </div>\`;
  }
}

customElements.define("app-localized-machines", LocalizedMachines);`,
    query: "page=1&size=5",
    render: `<app-localized-machines .provider=\${provider}></app-localized-machines>`,
  }),
  render: () => {
    const source = useMemo(
      () =>
        createLocaleSource(LOCALE_CONFIG, { persist: false, reflect: false }),
      [],
    );
    const [locale, setLocale] = useState<StoryLocale>("en");
    const provider = useStoryProvider({ query: "page=1&size=5" });
    const own = LOCALE_NAMES[locale];
    return html`<div lang=${locale} dir=${getDirection(LOCALE_CONFIG, locale)}
      ><fieldset aria-label=${own.language}
        >${LOCALES.map(
          (option) =>
            html`<button
              type="button"
              lang=${option.locale}
              aria-pressed=${String(locale === option.locale)}
              @click=${() => {
                source.set(option.locale);
                setLocale(option.locale);
              }}
              >${option.name}</button
            >`,
        )}</fieldset
      ><ds-data-views
        .provider=${provider}
        .messages=${LOCALE_MESSAGES[locale]}
        .labels=${LOCALE_LABELS[locale]}
        ><ds-data-views-search></ds-data-views-search
        ><ds-data-views-table
          label=${own.table}
          selectable
          .columns=${headedColumns}
        ></ds-data-views-table
        ><ds-data-views-pagination .sizes=${[5, 10]}></ds-data-views-pagination
      ></ds-data-views
    ></div>`;
  },
  play: async ({ canvasElement }) => {
    const canvas = queryDeep(canvasElement);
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
    // The table stands in its element's shadow root: the region is around it.
    const element = (table.getRootNode() as ShadowRoot).host;
    await expect(element.closest("[dir]")).toHaveAttribute("dir", "rtl");
  },
};
