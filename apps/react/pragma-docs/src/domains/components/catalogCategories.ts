/**
 * PROTOTYPE — a curated functional category for each catalog component,
 * kept in the docs app until the design-system graph can carry it. The
 * graph has no component category today (its `ds:category` classifies
 * status tags), so this map is a proposal for that data: a `ds:Component`
 * → category relation in the ontology. Keyed by the graph's `_meta.curie`;
 * a component with no entry falls into "Other". Server-safe: no React, no
 * CSS.
 *
 * Sources: Forms is every component implemented in
 * `packages/react/ds-global-form` (its `@implements` tags), plus the
 * catalog's other `*Field` components and query inputs; Actions is Button
 * and its family. The other groups are proposed from each component's name
 * and graph summary.
 */

/** The groups, in display order. "Other" collects anything unmapped. */
export const CATALOG_GROUPS = [
  { id: "actions", label: "Actions" },
  { id: "forms", label: "Forms" },
  { id: "navigation", label: "Navigation" },
  { id: "feedback", label: "Feedback and status" },
  { id: "overlays", label: "Overlays" },
  { id: "content", label: "Content and text" },
  { id: "data", label: "Data display" },
  { id: "layout", label: "Layout and containers" },
  { id: "other", label: "Other" },
] as const;

export type CatalogGroup = (typeof CATALOG_GROUPS)[number];
export type CatalogGroupId = CatalogGroup["id"];

export const CATALOG_CATEGORY_BY_CURIE: Readonly<
  Record<string, Exclude<CatalogGroupId, "other">>
> = {
  // Actions: Button and its family, and controls that act at once.
  "ds:global.component.button": "actions",
  "ds:global.component.button_link": "actions",
  "ds:global.component.dropdown_button": "actions",
  "ds:global.component.icon_button": "actions",
  "ds:global_dataviews.component.filter_button": "actions",
  "ds:global.component.mode_switcher": "actions",
  "ds:apps.component.toolbar": "actions",

  // Forms: implemented in @canonical/react-ds-global-form.
  "ds:global.component.checkbox_field": "forms",
  "ds:global.component.choices_field": "forms",
  "ds:global.component.color_field": "forms",
  "ds:global.component.combobox_field": "forms",
  "ds:global.component.date_field": "forms",
  "ds:global.component.date_time_field": "forms",
  "ds:global.component.file_upload_field": "forms",
  "ds:global.component.hidden_field": "forms",
  "ds:global.component.number_field": "forms",
  "ds:global.component.password_field": "forms",
  "ds:global.component.phone_field": "forms",
  "ds:global.component.range_field": "forms",
  "ds:global.component.rating_field": "forms",
  "ds:global.component.rich_choices_field": "forms",
  "ds:global.component.select_field": "forms",
  "ds:global.component.switch_field": "forms",
  "ds:global.component.text_field": "forms",
  "ds:global.component.textarea_field": "forms",
  "ds:global.component.time_field": "forms",
  // Forms, proposed: fields and inputs not (yet) in that package.
  "ds:global.component.markdown_editor_field": "forms",
  "ds:global.component.month_field": "forms",
  "ds:global.component.rich_text_field": "forms",
  "ds:global.component.search_field": "forms",
  "ds:global.component.segmented_control_field": "forms",
  "ds:global.component.segmented_control": "forms",
  "ds:global.component.rich_text_editor": "forms",
  "ds:global.component.query_builder": "forms",
  "ds:global_dataviews.component.query_bar": "forms",
  "ds:global_dataviews.component.query_chip": "forms",

  // Navigation: moving between pages, views and places in a page.
  "ds:global.component.breadcrumbs": "navigation",
  "ds:global.component.link": "navigation",
  "ds:global.component.links": "navigation",
  "ds:global.component.pagination": "navigation",
  "ds:global.component.tabs": "navigation",
  "ds:apps.component.navigation": "navigation",
  "ds:apps.component.side_navigation": "navigation",
  "ds:apps.component.file_tree": "navigation",
  "ds:sites_webcomponentsprototype.component.tabs": "navigation",

  // Feedback and status: messages and states the system reports.
  "ds:global.component.announcement": "feedback",
  "ds:global.component.notification_inline": "feedback",
  "ds:global.component.notification_toast": "feedback",
  "ds:apps.component.notification": "feedback",
  "ds:apps.component.status_bar": "feedback",
  "ds:apps.component.skeleton_loading": "feedback",

  // Overlays: content that opens above the page.
  "ds:global.component.contextual_menu": "overlays",
  "ds:global.component.popover": "overlays",
  "ds:global.component.tooltip": "overlays",
  "ds:global.component.wrapper_tooltip": "overlays",
  "ds:global.component.data_tooltip": "overlays",

  // Content and text: type, code and icons set in running content.
  "ds:global.component.heading": "content",
  "ds:global.component.code_snippet": "content",
  "ds:global.component.code_snippet-content": "content",
  "ds:global.component.code_snippet-header": "content",
  "ds:global.component.inline_code": "content",
  "ds:global.component.keyboard_key": "content",
  "ds:global.component.icon": "content",
  "ds:global.component.icon_in_container": "content",
  "ds:sites.component.quote": "content",
  "ds:sites_webcomponentsprototype.component.list": "content",

  // Data display: values, labels and records.
  "ds:global.component.avatar": "data",
  "ds:global.component.badge": "data",
  "ds:global.component.chip": "data",
  "ds:global.component.tag": "data",
  "ds:global.component.key_value_pair": "data",
  "ds:global.component.table": "data",
  "ds:global.component.timestamp": "data",
  "ds:global.component.relative_timestamp": "data",
  "ds:global.component.drag_and_drop_list": "data",
  "ds:apps.component.log": "data",

  // Layout and containers: surfaces and regions that hold other content.
  "ds:global.component.accordion": "layout",
  "ds:global.component.card": "layout",
  "ds:global.component.tile": "layout",
  "ds:apps.component.inline_panel": "layout",
  "ds:sites.component.section": "layout",
  "ds:sites.component.rule": "layout",
  "ds:sites.component.blog_card": "layout",
  "ds:sites.component.store_card": "layout",
  "ds:sites_webcomponentsprototype.component.blog_cards": "layout",
  "ds:sites_webcomponentsprototype.component.ctablock": "layout",
};

/** The group a component belongs to; "other" when the map has no entry. */
export const catalogGroupOf = (curie: string): CatalogGroupId =>
  CATALOG_CATEGORY_BY_CURIE[curie] ?? "other";
