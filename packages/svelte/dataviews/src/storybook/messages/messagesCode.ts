import showConsumerCode from "../showConsumerCode.js";

/** The stories of messages and locales, as an application would write them. */

/** The columns, whose host heads each row in the stories of a locale. */
const spellColumns = (headed: boolean): string =>
  `export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", sortable: true${headed ? ", rowHeader: true" : ""} },
    { field: "status" },
    { field: "cores" },
  ],
});`;

const FRENCH_LABELS = `
// The machines' names in French: data, not messages.
const FRENCH_LABELS: DataViewsLabels<typeof machineCollection.schema.fields> = {
  noun: { singular: "machine", plural: "machines", gender: "feminine" },
  fields: { name: "Hôte", status: "État", cores: "Cœurs" },
  options: {
    status: { running: "En marche", failed: "En panne", pending: "En attente" },
  },
};`;

const ARABIC_LABELS = `
// The forms "machine" takes in Arabic, one for each plural category.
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

export const ownWordsCode = showConsumerCode({
  parts: ["DataViews"],
  core: ["type DataViewsMessages"],
  columns: spellColumns(false),
  query: "q=nothing&page=1&size=5",
  declarations: `
// A few messages reworded; the rest stay English.
const OWN_WORDS: Partial<DataViewsMessages> = {
  search: "Find a machine",
  statusNoResults: () => "No machine matches this search.",
  pageCount: (pages) => \`of \${pages} \${pages === 1 ? "screen" : "screens"}\`,
};`,
  markup: `<DataViews {provider} messages={OWN_WORDS}>
  <DataViewsSearch />
  <DataViewsTable {columns} label="Machines" />
  <DataViewsPagination sizes={[5, 10]} />
</DataViews>`,
});

export const frenchCode = showConsumerCode({
  parts: ["DataViews"],
  core: ["type DataViewsLabels"],
  imports: `// A whole record: every message in French.
import fr from "./fr.js";`,
  columns: spellColumns(false),
  query: "page=1&size=5",
  declarations: FRENCH_LABELS,
  markup: `<div lang="fr">
  <DataViews {provider} messages={fr} labels={FRENCH_LABELS}>
    <DataViewsSearch />
    <DataViewsFilters />
    <DataViewsTable
      {columns}
      label="Machines"
      selectable
      getRowLabel={(machine) => machine.name}
    />
    <DataViewsPagination sizes={[5, 10]} />
    <DataViewsActionBar />
  </DataViews>
</div>`,
});

export const standaloneCode = showConsumerCode({
  parts: [],
  core: ["type DataViewsLabels"],
  imports: `// A whole record: every message in French.
import fr from "./fr.js";`,
  columns: spellColumns(false),
  query: "page=1&size=5",
  declarations: FRENCH_LABELS,
  markup: `<div lang="fr">
  <DataViewsTable
    {provider}
    {columns}
    label="Machines"
    messages={fr}
    labels={FRENCH_LABELS}
  />
  <DataViewsPagination
    {provider}
    sizes={[5, 10]}
    messages={fr}
    labels={FRENCH_LABELS}
  />
</div>`,
});

export const arabicCode = showConsumerCode({
  parts: ["DataViews"],
  core: ["type DataViewsLabels"],
  imports: `// A whole record: every message in Arabic.
import ar from "./ar.js";`,
  columns: spellColumns(true),
  query: "page=1&size=100",
  declarations: ARABIC_LABELS,
  markup: `<div lang="ar" dir="rtl">
  <DataViews {provider} messages={ar} labels={ARABIC_LABELS}>
    <DataViewsSearch />
    <DataViewsTable {columns} label="الأجهزة" selectable />
    <DataViewsPagination sizes={[5, 100]} />
    <DataViewsActionBar />
  </DataViews>
</div>`,
});

export const switchedCode = showConsumerCode({
  parts: ["DataViews"],
  imports: `import { getDirection } from "@canonical/i18n-core";
// One set of labels, and of names for the regions, for each locale.
import { LABELS, NAMES } from "./labels.js";
import { config, locale, MESSAGES } from "./locale.js";`,
  columns: spellColumns(true),
  files: `// locale.ts
import type { DataViewsMessages } from "@canonical/dataviews-core";
import {
  createLocaleSource,
  type I18nConfig,
  type Translations,
} from "@canonical/i18n-core";
import ar from "./ar.js";
import fr from "./fr.js";

export const config = {
  locales: ["en", "fr", "ar"],
  defaultLocale: "en",
} satisfies I18nConfig;

// The active locale, kept to this region: the page's own language stays.
export const locale = createLocaleSource(config, { persist: false, reflect: false });

// English is the default, so its record has nothing to say.
export const MESSAGES: Translations<Partial<DataViewsMessages>> = { en: {}, fr, ar };`,
  query: "page=1&size=5",
  declarations: `
// Each locale, named in its own language.
const LOCALES = [
  { tag: "en", name: "English" },
  { tag: "fr", name: "Français" },
  { tag: "ar", name: "العربية" },
];`,
  markup: `<div lang={$locale} dir={getDirection(config, $locale)}>
  <fieldset aria-label={NAMES[$locale]?.language}>
    {#each LOCALES as { tag, name } (tag)}
      <button
        type="button"
        lang={tag}
        aria-pressed={$locale === tag}
        onclick={() => locale.set(tag)}
      >
        {name}
      </button>
    {/each}
  </fieldset>
  <DataViews {provider} messages={MESSAGES[$locale]} labels={LABELS[$locale]}>
    <DataViewsSearch />
    <DataViewsTable {columns} label={NAMES[$locale]?.table ?? "Machines"} selectable />
    <DataViewsPagination sizes={[5, 10]} />
  </DataViews>
</div>`,
});
