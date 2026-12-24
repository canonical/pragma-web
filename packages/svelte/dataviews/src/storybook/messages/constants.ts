/** The words and names the stories of messages and locales share. */

import type {
  DataViewsLabels,
  DataViewsMessages,
} from "@canonical/dataviews-core";
import { resolveMessages } from "@canonical/dataviews-core/bindings";
import { ar, fr, machineCollection } from "@canonical/dataviews-core/testing";
import { createColumns } from "../../lib/columns/index.js";
import type { MachineFields } from "../types.js";

/** A locale the switch offers. */
export type StoryLocale = "en" | "fr" | "ar";

/**
 * A few messages reworded for a product, at module scope so their identity
 * stays the same. The rest stay English.
 */
export const OWN_WORDS: Partial<DataViewsMessages> = {
  search: "Find a machine",
  statusNoResults: () => "No machine matches this search.",
  pageCount: (pages) => `of ${pages} ${pages === 1 ? "screen" : "screens"}`,
};

/** Each column headed by its field's label. */
export const columns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", sortable: true },
    { field: "status" },
    { field: "cores" },
  ],
});

/** The columns of the locale stories, the host heading each row. */
export const headedColumns = createColumns({
  collection: machineCollection,
  columns: [
    { field: "name", sortable: true, rowHeader: true },
    { field: "status" },
    { field: "cores" },
  ],
});

/**
 * The machines' names in French: data, not messages. The noun is feminine,
 * so the French record agrees with it.
 */
export const FRENCH_LABELS: DataViewsLabels<MachineFields> = {
  noun: { singular: "machine", plural: "machines", gender: "feminine" },
  fields: { name: "Hôte", status: "État", cores: "Cœurs" },
  options: {
    status: { running: "En marche", failed: "En panne", pending: "En attente" },
  },
};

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
export const ARABIC_LABELS: DataViewsLabels<MachineFields> = {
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

/** The messages of the locale switch, one record per locale. */
export const LOCALE_MESSAGES: Readonly<Record<StoryLocale, DataViewsMessages>> =
  { en: resolveMessages(), fr, ar };

/** The machines' names, one set per locale. */
export const LOCALE_LABELS: Readonly<
  Record<StoryLocale, DataViewsLabels<MachineFields>>
> = { en: {}, fr: FRENCH_LABELS, ar: ARABIC_LABELS };

/** The names the story gives its own regions, one set per locale. */
export const LOCALE_NAMES: Readonly<
  Record<StoryLocale, { readonly table: string; readonly language: string }>
> = {
  en: { table: "Machines", language: "Language" },
  fr: { table: "Machines", language: "Langue" },
  ar: { table: "الأجهزة", language: "اللغة" },
};

/** The locales the switch offers, each named in its own language. */
export const LOCALES: readonly {
  readonly locale: StoryLocale;
  readonly name: string;
}[] = [
  { locale: "en", name: "English" },
  { locale: "fr", name: "Français" },
  { locale: "ar", name: "العربية" },
];

/** The locales written right to left. */
export const RTL_LOCALES: readonly StoryLocale[] = ["ar"];
