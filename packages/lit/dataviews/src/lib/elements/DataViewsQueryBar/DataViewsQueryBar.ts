/*
 * Past the size a file usually keeps: one element draws the field, the quick
 * filters and the sheet in one shadow root, since an id reaches no further
 * than its root, and what joins the three is the element's own state: three
 * machines built from one another, the sheet's announcer in place of the
 * root's, and the focus told to each. The templates and the controllers that
 * stand without that state are in `common/`.
 */
import {
  createAnnouncer,
  createQueryBar,
  createQueryBarSheet,
  createQuickFilters,
  ENTRY_ID,
  hasDestinations,
  listHiddenFields,
  QUERY_KEYS,
  type QueryBar,
  type QueryBarClause,
  type QueryBarConfig,
  type QueryBarSheet,
  type QueryBarState,
  type QuickFilters,
  type QuickFiltersConfig,
  readKeyPress,
} from "@canonical/dataviews-core/bindings";
import {
  html,
  isServer,
  nothing,
  type PropertyValues,
  type TemplateResult,
  unsafeCSS,
} from "lit";
import { property } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import type { RootValue } from "../../common/context/types.js";
import FocusWatchController from "../../common/controllers/FocusWatchController.js";
import FormResetController from "../../common/controllers/FormResetController.js";
import followDestinations from "../../common/controllers/followDestinations.js";
import MachineController from "../../common/controllers/MachineController.js";
import RootedElement from "../../common/elements/RootedElement.js";
import FiltersController from "../../common/filters/FiltersController.js";
import renderFiltersForm from "../../common/filters/renderFiltersForm.js";
import interceptSubmit from "../../common/forms/interceptSubmit.js";
import renderHiddenFields from "../../common/forms/renderHiddenFields.js";
import {
  ANNOUNCER,
  ASSISTIVE_TEXT,
  BADGE,
  BASE,
  BUTTON,
  CHECKBOX_INPUT,
  CONDITION_MARK,
  DATE_INPUT,
  FILTER_BUTTON,
  FILTER_OPTIONS,
  FILTERS_FORM,
  ICON,
  INPUT_FRAME,
  LAYERS,
  QUERY_BAR,
  QUERY_CHIP,
  QUERY_CHIPS,
  QUERY_INPUT,
  RADIO_INPUT,
  SPINNER,
  TEXT_INPUT,
} from "../../common/styles/constants.js";
import renderAnnouncer from "../../common/templates/renderAnnouncer.js";
import DataViewsValueController from "../../controllers/DataViewsValueController.js";
import ChipLayoutController from "./common/ChipLayoutController.js";
import clearQuickFilters from "./common/clearQuickFilters.js";
import focusFirstControl from "./common/focusFirstControl.js";
import lockPageScroll from "./common/lockPageScroll.js";
import NarrowController from "./common/NarrowController.js";
import placeUnderFocus, { supportsAnchors } from "./common/placeUnderFocus.js";
import renderMessageLine from "./common/renderMessageLine.js";
import renderQueryChip from "./common/renderQueryChip.js";
import renderQueryChips from "./common/renderQueryChips.js";
import renderQueryInput from "./common/renderQueryInput.js";
import renderQuickFilter from "./common/renderQuickFilter.js";
import renderSheet from "./common/renderSheet.js";
import renderSummaryButton from "./common/renderSummaryButton.js";
import runInvokerFallback from "./common/runInvokerFallback.js";
import spellCombobox from "./common/spellCombobox.js";
import hostSheet from "./styles.css?inline";
import type { DataViewsQueryBarProps } from "./types.js";

const componentCssClassName = "ds data-views-query-bar";
const disclosureCssClassName = "ds data-views-query-bar-filters-disclosure";

/** The ids of what the bar's one shadow root names. */
const IDS = {
  sheet: "sheet",
  /** The field's suggestions, and what refers to them. */
  input: "input",
  disclosedFilters: "disclosed-filters",
  sheetFilters: "sheet-filters",
};

/** What the form's own input submits. */
const OWN_KEYS: readonly string[] = [QUERY_KEYS.search];

/** What a machine takes beside the words, where it takes nothing. */
const NO_CONFIG = {};

/** The property the bar's rows below the field are moved down by. */
const FIELD_OVERFLOW = "--data-views-query-bar-field-overflow";

/** The property of an open clause's entry that says how it is typed. */
const readFormat = ({
  format,
  template,
}: NonNullable<QueryBarClause["entry"]>): {
  readonly formatDescription: string | undefined;
  readonly template: string | undefined;
} =>
  format === null || template === null
    ? { formatDescription: format ?? undefined, template: undefined }
    : { formatDescription: format, template };

/**
 * A query bar narrows a collection with typed clauses and free text in one
 * field. Each clause is a query chip: a field, an operator and a value. It
 * places them in a query input, whose suggestions it fills with fields,
 * operators and values as the person types. It commits each clause to the
 * store's query state, and it reads the chips, the counts and the current
 * marks from that state. It needs no grammar: every clause is built from
 * suggestions.
 *
 * The query bar: the search and the filters as one line of editable clauses,
 * with quick filters beside it, and a sheet in its narrow form. All of it is
 * drawn in one shadow root, so every reference between its controls holds
 * before scripts run.
 *
 * Outside a root it draws nothing and says so once in the browser's console; on
 * the server it throws.
 *
 * `import "@canonical/dataviews-lit/DataViewsQueryBar";`
 *
 * @implements ds:global_dataviews.component.query_bar
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default class DataViewsQueryBar
  extends RootedElement
  implements DataViewsQueryBarProps
{
  static override readonly styles = [
    LAYERS,
    ...BASE,
    BADGE,
    BUTTON,
    ICON,
    SPINNER,
    INPUT_FRAME,
    CHECKBOX_INPUT,
    DATE_INPUT,
    RADIO_INPUT,
    TEXT_INPUT,
    ...FILTERS_FORM,
    ...QUERY_BAR,
    FILTER_BUTTON,
    ...FILTER_OPTIONS,
    ...QUERY_CHIP,
    QUERY_CHIPS,
    ...QUERY_INPUT,
    ANNOUNCER,
    ASSISTIVE_TEXT,
    CONDITION_MARK,
    unsafeCSS(hostSheet),
  ];

  /**
   * The field's name; the messages' `queryBar` by default. Attribute `label`.
   */
  @property()
  label: string | undefined;

  /**
   * The fields shown as quick filters beside the field, in order. A name takes
   * the arrangement its field suits; an entry with an `arrangement` takes that
   * one. A name the collection lacks throws when it draws. Property only.
   */
  @property({ attribute: false })
  quickFilters: QuickFiltersConfig["fields"] | undefined;

  /**
   * Named values for each field, offered first among its value options and
   * resolved when committed. A name the collection lacks throws when it draws.
   * Property only.
   */
  @property({ attribute: false })
  presets: QueryBarConfig["presets"] | undefined;

  /** Whether the narrow form's sheet shows. */
  private isSheetOpen = false;
  /** The panels of the quick filters that show, by their field. */
  private readonly openPanels = new Set<string>();
  /** What the reader typed in a server's entry before scripts ran. */
  private typed: string | undefined;
  /** Whether a drawing starts with the focus in the filters' disclosure. */
  private wasInDisclosure = false;
  /** The quick filter's panel whose submit has the focus as a drawing starts. */
  private panelOfSubmit: HTMLElement | undefined;
  private releaseScroll: (() => void) | undefined;
  private stopSheetVoice: (() => void) | undefined;
  private fieldObserver: ResizeObserver | undefined;
  private measuredField: Element | undefined;
  /** The suggestions as last shown: a popover is shown and hidden by script. */
  private areSuggestionsShown = false;
  private stopFollowingPage: (() => void) | undefined;

  /**
   * The sheet's own announcer: a modal dialog makes the page's region inert,
   * so while it is open every part speaks through the dialog's.
   */
  private readonly sheetAnnouncer = createAnnouncer<TemplateResult>({
    latestOnly: true,
  });
  private readonly sheetSaid = new DataViewsValueController(
    this,
    () => this.sheetAnnouncer.state,
  );
  private voiced:
    | {
        readonly scope: RootValue;
        readonly open: boolean;
        readonly voice: RootValue;
      }
    | undefined;
  private barConfig: QueryBarConfig = {};
  private quickConfig: QuickFiltersConfig = { fields: [] };

  // Before the bar's: where a clause is removed in the open sheet, the
  // sheet answers its own request for focus first, and the bar, which then
  // moves focus only where it was lost, leaves it there.
  private readonly sheet: MachineController<object, QueryBarSheet> =
    new MachineController(
      this,
      (scope) => {
        const bar = this.bar.machine;
        if (bar === undefined) {
          throw new Error("the sheet is built with its bar");
        }
        return createQueryBarSheet(scope, { bar });
      },
      {
        scope: () => this.voice,
        config: () => NO_CONFIG,
        part: () => this.dialog,
        isScripted: () => this.scripted,
      },
    );
  private readonly bar: MachineController<QueryBarConfig, QueryBar> =
    new MachineController(this, createQueryBar, this.readBarOptions());
  private readonly quick = new MachineController<
    QuickFiltersConfig,
    QuickFilters
  >(this, createQuickFilters, {
    scope: () => this.voice,
    config: () => this.readQuickConfig(),
    part: () => this.quickPart,
    isScripted: () => this.scripted,
  });
  /** The filters form beside the bar before scripts run, over an address. */
  private readonly disclosedFilters = new FiltersController(this, {
    scope: () => (this.isLinked && !this.scripted ? this.voice : undefined),
    primary: () => undefined,
    form: () => this.renderRoot.querySelector(`#${IDS.disclosedFilters}`),
    isScripted: () => this.scripted,
  });
  /** The filters form in the sheet, while its body is drawn. */
  private readonly sheetFilters = new FiltersController(this, {
    scope: () =>
      (this.scripted ? this.isSheetOpen : this.isLinked)
        ? this.voice
        : undefined,
    primary: () => undefined,
    form: () => this.renderRoot.querySelector(`#${IDS.sheetFilters}`),
    isScripted: () => this.scripted,
  });
  private readonly chipLayout = new ChipLayoutController(this);

  constructor() {
    super();
    followDestinations(this, () => this.scope?.provider);
    new DataViewsValueController(
      this,
      () => this.scope?.provider.store.query.state,
    );
    new FocusWatchController(this, () => this.innerRoot, {
      arrive: (id) => {
        // A quick filter is not the bar: its clause ends as one takes focus.
        if (this.isInQuickFilters(this.shadowRoot?.activeElement ?? null)) {
          this.bar.machine?.leave();
        } else {
          this.bar.machine?.arrive(id);
        }
      },
      leave: () => this.bar.machine?.leave(),
    });
    new FocusWatchController(
      this,
      () => this.quickPart,
      {
        arrive: (id) => this.quick.machine?.arrive(id),
        leave: () => this.quick.machine?.leave(),
      },
      { atOnce: true },
    );
    // A panel's own form, over an address, holds its field alone; one of the
    // application's around the bar holds every panel.
    new FormResetController(
      this,
      (form) => this.isInQuickFilters(form) || form === this.closest("form"),
      (form) => this.clearPanels(form),
    );
    new FocusWatchController(this, () => this.dialog, {
      arrive: (id) => this.sheet.machine?.arrive(id),
      leave: () => this.sheet.machine?.leave(),
    });
    new NarrowController(this, {
      entry: () => this.entry,
      onNarrow: () => this.bar.machine?.setSearchOnly(true),
      onWide: () => {
        // Widened with the sheet open, as a phone turned: the summary that
        // opened it is gone, so the sheet closes and focus goes to the entry.
        const { dialog } = this;
        if (dialog?.open === true) {
          dialog.close();
          this.entry?.focus();
        }
        this.bar.machine?.setSearchOnly(false);
      },
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.releaseScroll?.();
    this.releaseScroll = undefined;
    this.stopSheetVoice?.();
    this.stopSheetVoice = undefined;
    this.fieldObserver?.disconnect();
    this.fieldObserver = undefined;
    this.measuredField = undefined;
    this.stopFollowingPage?.();
    this.stopFollowingPage = undefined;
  }

  /**
   * @throws Where `presets` names a field the collection lacks.
   */
  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    const schema = this.scope?.provider.collection.schema;
    for (const field of Object.keys(this.presets ?? {})) {
      if (schema !== undefined && schema.findField(field) === undefined) {
        throw new Error(
          `<${this.localName}>: the schema has no field "${field}" to offer presets for`,
        );
      }
    }
    if (!isServer && !this.hasUpdated && !this.scripted) {
      // The first drawing over a server's page writes the applied search
      // over what the reader typed meanwhile: read it first.
      this.typed = this.shadowRoot?.querySelector<HTMLInputElement>(
        ".ds.query-input-entry",
      )?.value;
    }
  }

  protected override render(): TemplateResult | typeof nothing {
    const { scope } = this;
    const bar = this.bar.machine;
    const quick = this.quick.machine;
    const sheet = this.sheet.machine;
    if (
      scope === undefined ||
      bar === undefined ||
      quick === undefined ||
      sheet === undefined
    ) {
      return nothing;
    }
    const { messages, names } = scope;
    const { scripted, isLinked } = this;
    const state = bar.state.get();
    const { filters } = quick.state.get();
    const search = this.renderSearch(bar, state);
    return html`<div
        class=${componentCssClassName}
        ?data-hydrated=${scripted}
        data-control=${scripted ? "query-bar" : nothing}
        @keydown=${this.handleKeyDown}
        @focusout=${this.handleFocusOut}
      >
        ${
          filters.length === 0
            ? search
            : html`<div class="line">
                ${search}
                <div
                  class="quick-filters"
                  @focusout=${this.handleQuickFocusOut}
                >
                  ${repeat(
                    filters,
                    ({ field }) => field,
                    (filter) =>
                      renderQuickFilter({
                        filter,
                        filters: quick,
                        hasHref: isLinked,
                        isOpen: this.openPanels.has(filter.field),
                        scripted,
                        submitLabel: messages.submitQuickFilter,
                        onToggle: (open) =>
                          this.togglePanel(filter.field, open),
                      }),
                  )}
                </div>
              </div>`
        }${renderSummaryButton({
          sheetId: IDS.sheet,
          applied: state.applied,
          label: messages.filters,
          appliedLabel: messages.filtersApplied({ applied: state.applied }),
          onClick: this.showSheet,
        })}${renderMessageLine(
          state.notices.map(
            ({ id, severity, text, mergeLabel, mergeHref }) => ({
              id,
              severity,
              text,
              action:
                mergeLabel === null
                  ? undefined
                  : scripted
                    ? { label: mergeLabel, onAction: () => bar.merge(id) }
                    : // Before scripts, a link to the merged query where
                      // there is an address.
                      mergeHref === null
                      ? undefined
                      : { label: mergeLabel, href: mergeHref },
            }),
          ),
        )}${
          isLinked && !scripted
            ? html`<details class=${`${disclosureCssClassName} filters`}>
                <summary class="summary"
                  >${messages.filtersDisclosure({
                    applied: state.applied,
                  })}</summary
                >
                ${this.renderFilters(this.disclosedFilters, IDS.disclosedFilters)}
              </details>`
            : nothing
        }
      </div>
      ${renderSheet({
        id: IDS.sheet,
        sheet,
        state: sheet.state.get(),
        messages,
        title: messages.filterSheet({ noun: names.noun }),
        filters: this.renderFilters(
          this.sheetFilters,
          IDS.sheetFilters,
          "filters",
          sheet.state.get().filtersId,
        ),
        filtersFormId: IDS.sheetFilters,
        region:
          scripted && this.isSheetOpen
            ? renderAnnouncer(this.sheetSaid.value ?? [], { atomic: true })
            : nothing,
        isOpen: this.isSheetOpen,
        hasHref: isLinked,
        scripted,
        onClose: this.closeSheet,
      })}`;
  }

  protected override update(changed: PropertyValues): void {
    const active = this.shadowRoot?.activeElement;
    this.wasInDisclosure = active?.closest("details.filters") != null;
    this.panelOfSubmit =
      active
        ?.closest(".quick-filters .apply")
        ?.closest<HTMLElement>(".ds.filter-button-panel") ?? undefined;
    super.update(changed);
  }

  protected override updated(changed: PropertyValues): void {
    const bar = this.bar.machine;
    const { typed, dialog } = this;
    this.typed = undefined;
    if (bar !== undefined && this.sheet.machine !== undefined) {
      if (!this.scripted && dialog?.open === true) {
        // A dialog opened before scripts ran is open as they take over.
        this.setSheetOpen(true);
      }
      if (
        typed !== undefined &&
        typed !==
          (this.scope?.provider.store.query.state.get().slice.search ?? "")
      ) {
        // What was typed in the plain input before scripts ran is kept.
        bar.type(ENTRY_ID, typed);
      }
      this.showSuggestions(bar.state.get());
      this.measureField();
    }
    if (
      this.panelOfSubmit !== undefined &&
      this.shadowRoot?.activeElement === null
    ) {
      // The submit goes once scripts run: a reader on it goes on where the
      // panel takes the focus as it opens, before the base class would put
      // them on the panel, the nearest control around it.
      focusFirstControl(this.panelOfSubmit);
    }
    super.updated(changed);
    if (this.wasInDisclosure && this.shadowRoot?.activeElement === null) {
      // The disclosure goes once scripts run, and its fields have no match in
      // the bar: a reader in one of them goes on in the bar's entry.
      this.entry?.focus();
    }
  }

  /** What is typed in a quick filter applies as its reader leaves the field. */
  protected override applyLeft(control: Element): void {
    if (this.isInQuickFilters(control)) {
      this.quick.machine?.leave();
    }
  }

  /** Whether the navigation spells addresses, as links and GET forms need. */
  private get isLinked(): boolean {
    const provider = this.scope?.provider;
    return provider !== undefined && hasDestinations(provider);
  }

  /**
   * What every part of the bar is built from: the root's value, with the
   * sheet's announcer in place of the root's while the sheet is open.
   */
  private get voice(): RootValue | undefined {
    const { scope, isSheetOpen } = this;
    if (scope === undefined) {
      return undefined;
    }
    if (this.voiced?.scope !== scope || this.voiced.open !== isSheetOpen) {
      this.voiced = {
        scope,
        open: isSheetOpen,
        voice: isSheetOpen
          ? { ...scope, announcer: this.sheetAnnouncer }
          : scope,
      };
    }
    return this.voiced.voice;
  }

  private get entry(): HTMLInputElement | null {
    return this.renderRoot.querySelector<HTMLInputElement>(
      ".ds.query-input-entry",
    );
  }

  private get quickPart(): HTMLElement | null {
    return this.renderRoot.querySelector<HTMLElement>(".quick-filters");
  }

  private get dialog(): HTMLDialogElement | null {
    return this.renderRoot.querySelector<HTMLDialogElement>(`#${IDS.sheet}`);
  }

  /** What the bar's machine is held with; read once, as the bar is made. */
  private readBarOptions(): ConstructorParameters<
    typeof MachineController<QueryBarConfig, QueryBar>
  >[2] {
    const isNarrow = (): boolean =>
      this.bar.machine?.state.get().searchOnly === true;
    return {
      scope: () => this.voice,
      config: () => this.readBarConfig(),
      part: () => this.innerRoot,
      isScripted: () => this.scripted,
      // Narrow, the summary button is in the bar too, and keeps its focus.
      get onlyIfLost(): boolean {
        return isNarrow();
      },
    };
  }

  /** The same object while the presets are the same. */
  private readBarConfig(): QueryBarConfig {
    if (this.barConfig.presets !== this.presets) {
      this.barConfig =
        this.presets === undefined ? {} : { presets: this.presets };
    }
    return this.barConfig;
  }

  /** The same object while the same filters are asked for, arranged the same. */
  private readQuickConfig(): QuickFiltersConfig {
    const fields = this.quickFilters ?? [];
    if (JSON.stringify(fields) !== JSON.stringify(this.quickConfig.fields)) {
      this.quickConfig = { fields };
    }
    return this.quickConfig;
  }

  /** The bar's field, in a GET search form where the address is spelled. */
  private renderSearch(bar: QueryBar, state: QueryBarState): TemplateResult {
    const { scope, scripted, isLinked } = this;
    if (scope === undefined) {
      return html``;
    }
    const { messages, names, provider } = scope;
    const { suggestions, searchOnly, tabStop, clauses } = state;
    const isListed =
      suggestions.status === "open" || suggestions.status === "loading";
    const options = isListed ? suggestions.options : [];
    const highlighted = isListed
      ? (suggestions.highlighted ?? undefined)
      : undefined;
    const footer =
      suggestions.status === "closed"
        ? undefined
        : (suggestions.footer ?? undefined);
    const isOpen = scripted && suggestions.status !== "closed";
    const onHighlight = (id: string | undefined): void =>
      bar.highlight(id ?? null);
    // A chip's entry controls the list while a chip holds the tab stop.
    const chipCombobox = spellCombobox({
      prefix: IDS.input,
      isOpen,
      holdsStop: tabStop !== ENTRY_ID,
      highlighted,
      hasFooter: footer !== undefined,
      onHighlight,
    });
    const field = renderQueryInput({
      prefix: IDS.input,
      // Narrow, the entry only searches, and is named and prompted so.
      label:
        this.label ??
        (searchOnly
          ? messages.searchEntry({ noun: names.noun })
          : messages.queryBar({ noun: names.noun })),
      // Narrow, the keys the description names reach no chip.
      description: searchOnly ? undefined : messages.queryBarDescription,
      placeholder: searchOnly
        ? messages.searchEntryPlaceholder
        : messages.queryBarPlaceholder,
      value: state.text,
      name: isLinked ? QUERY_KEYS.search : undefined,
      open: suggestions.status !== "closed",
      options,
      highlighted,
      loading: suggestions.status === "loading",
      loadingLabel:
        suggestions.status === "loading" ? suggestions.text : undefined,
      emptyText: suggestions.status === "empty" ? suggestions.text : undefined,
      footer,
      tabStop,
      hiddenCount: this.chipLayout.hiddenCount,
      hiddenLabel: messages.hiddenChips,
      scripted,
      // The clear control shows only while there is something to clear:
      // before scripts, as a link to the query without its filters and
      // search.
      clear: state.clearable
        ? {
            label: messages.clearFiltersAndSearch,
            href: scripted ? undefined : (state.clearHref ?? undefined),
            onClear: bar.clear,
          }
        : undefined,
      onInput: (text) => bar.type(ENTRY_ID, text),
      onSelect: bar.choose,
      onHighlight,
      // Narrow, the chips are the sheet's: the entry holds none, so it
      // shows its prompt. Before scripts, the stylesheet hides them.
      chips:
        searchOnly || clauses.length === 0
          ? undefined
          : renderQueryChips({
              label: messages.appliedFilters,
              chips: clauses.map((clause) => ({
                key: clause.id,
                chip: this.renderChip(bar, clause, tabStop, chipCombobox),
              })),
            }),
    });
    if (!isLinked) {
      return field;
    }
    const query = provider.store.query;
    const { slice, window } = query.state.get();
    return html`<search class="search"
      ><form method="get" @submit=${interceptSubmit}>
        ${field}${renderHiddenFields(
          listHiddenFields(
            query.spellHref({
              slice: { ...slice, search: null },
              window: { ...window, page: 1, cursor: null },
            }),
            OWN_KEYS,
          ),
        )}
      </form></search
    >`;
  }

  /**
   * One clause of the query as a chip, applied, refused, being built or
   * being edited: a segment for each part it shows, each editing its part,
   * and an entry where one is typed in.
   */
  private renderChip(
    bar: QueryBar,
    clause: QueryBarClause,
    tabStop: string,
    combobox: ReturnType<typeof spellCombobox>,
  ): TemplateResult {
    const { id, refusal, entry } = clause;
    const parts: Parameters<typeof renderQueryChip>[0]["parts"][number][] =
      clause.parts.map((part) => ({
        kind: "segment",
        key: part.id,
        control: part.id,
        text: part.shown,
        condition: part.condition ?? undefined,
        label: part.spoken ?? undefined,
        description: refusal ?? undefined,
        onActivate: refusal === null ? () => bar.edit(part.id) : undefined,
      }));
    if (entry !== null) {
      parts.splice(entry.position, 0, {
        kind: "entry",
        // Keyed by its name, so each part's entry is a new focus, which
        // screen readers announce.
        key: `entry:${entry.label}`,
        control: entry.id,
        label: entry.label,
        value: entry.value,
        ...readFormat(entry),
        suffix: entry.suffix ?? undefined,
        invalid: entry.fault !== null,
        description: entry.fault ?? undefined,
        combobox,
        onInput: (text) => bar.type(entry.id, text),
      });
    }
    return renderQueryChip({
      id: `chip-${encodeURIComponent(id)}`,
      prefix: `chip-${encodeURIComponent(id)}`,
      label: clause.label,
      severity: refusal === null ? undefined : "error",
      parts,
      tabStop,
      scripted: this.scripted,
      remove: {
        label: clause.removeLabel,
        control: clause.removeId,
        href: this.scripted ? undefined : (clause.removeHref ?? undefined),
        onRemove: () => bar.remove(id),
      },
    });
  }

  /** One of the bar's filters forms, where its machine stands. */
  private renderFilters(
    { machine, state }: FiltersController,
    id: string,
    className?: string,
    control?: string,
  ): TemplateResult | typeof nothing {
    const messages = this.scope?.messages;
    return machine === undefined ||
      state === undefined ||
      messages === undefined
      ? nothing
      : renderFiltersForm({
          filters: machine,
          state,
          label: messages.filters,
          messages,
          id,
          className,
          control,
          scripted: this.scripted,
        });
  }

  private isInQuickFilters(element: EventTarget | null): boolean {
    return (
      element instanceof Node && this.quickPart?.contains(element) === true
    );
  }

  /**
   * Clear the quick filters whose panels a form holds. Those shown as words
   * are buttons, which the reset of a form leaves alone.
   */
  private clearPanels(form: HTMLFormElement): void {
    const query = this.scope?.provider.store.query;
    const quick = this.quick.machine;
    if (query === undefined || quick === undefined) return;
    const panel = this.isInQuickFilters(form)
      ? form.closest<HTMLElement>("[data-control]")
      : null;
    clearQuickFilters(
      query,
      quick,
      quick.state
        .get()
        .filters.filter(
          (filter) =>
            filter.arrangement === "button" &&
            (panel === null || filter.panelId === panel.dataset.control),
        ),
    );
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement;
    const id = target.closest<HTMLElement>("[data-control]")?.dataset.control;
    const bar = this.bar.machine;
    if (event.defaultPrevented || id === undefined || bar === undefined) {
      return;
    }
    const isTaken = bar.press(id, {
      ...readKeyPress(
        event,
        target instanceof HTMLInputElement ? target : null,
      ),
      direction:
        getComputedStyle(event.currentTarget as Element).direction === "rtl"
          ? "rtl"
          : "ltr",
    });
    if (isTaken) event.preventDefault();
  };

  /** An open clause applies before the press on a quick filter lands. */
  private readonly handleFocusOut = (event: FocusEvent): void => {
    if (this.isInQuickFilters(event.relatedTarget)) {
      this.bar.machine?.leave();
    }
  };

  /**
   * Focus going to a chip arrives before what is typed in a panel applies,
   * which can remove that very chip: heard before the quick filters hear it.
   */
  private readonly handleQuickFocusOut = {
    capture: true,
    handleEvent: ({ relatedTarget }: FocusEvent): void => {
      if (
        !(relatedTarget instanceof Element) ||
        this.isInQuickFilters(relatedTarget)
      ) {
        return;
      }
      const id = relatedTarget.closest<HTMLElement>(
        ".ds.query-input [data-control]",
      )?.dataset.control;
      if (id !== undefined) this.bar.machine?.arrive(id);
    },
  };

  private togglePanel(field: string, open: boolean): void {
    if (open === this.openPanels.has(field)) return;
    if (open) this.openPanels.add(field);
    else this.openPanels.delete(field);
    this.requestUpdate();
  }

  /** Each quick filter's panel hides as the sheet shows. */
  private hidePanels(): void {
    for (const panel of this.renderRoot.querySelectorAll<HTMLElement>(
      ".ds.filter-button-panel",
    )) {
      if (panel.matches(":popover-open")) panel.hidePopover();
    }
  }

  private readonly showSheet = (event: MouseEvent): void => {
    // WebKit focuses no button it presses: focused, the summary is what the
    // dialog gives focus back to as it closes.
    (event.currentTarget as HTMLElement).focus({ preventScroll: true });
    this.hidePanels();
    this.setSheetOpen(true);
    runInvokerFallback(event);
  };

  private readonly closeSheet = (): void => {
    this.setSheetOpen(false);
  };

  /**
   * The sheet opened or closed: its machine is told, its own region speaks
   * while it is open, and the page behind it holds still.
   */
  private setSheetOpen(open: boolean): void {
    if (open === this.isSheetOpen) return;
    this.isSheetOpen = open;
    if (open) {
      this.stopSheetVoice = this.sheetAnnouncer.observe();
      this.releaseScroll = lockPageScroll(this.ownerDocument);
    } else {
      this.stopSheetVoice?.();
      this.stopSheetVoice = undefined;
      this.releaseScroll?.();
      this.releaseScroll = undefined;
    }
    this.sheet.machine?.setOpen(open);
    this.requestUpdate();
  }

  /**
   * Show and hide the suggestions, a manual popover, and, while they show,
   * place them again after every drawing, as the focused entry moves or the
   * field wraps.
   */
  private showSuggestions({ suggestions }: QueryBarState): void {
    const popover = this.renderRoot.querySelector<HTMLElement>(
      ".ds.query-input-suggestions",
    );
    const isOpen = popover !== null && suggestions.status !== "closed";
    if (popover !== null && this.areSuggestionsShown !== isOpen) {
      if (isOpen) popover.showPopover();
      else popover.hidePopover();
    }
    this.areSuggestionsShown = isOpen;
    if (popover === null || !isOpen) {
      this.stopFollowingPage?.();
      this.stopFollowingPage = undefined;
      return;
    }
    placeUnderFocus(popover);
    if (this.stopFollowingPage === undefined && !supportsAnchors()) {
      // Without anchor positioning, it also follows a scroll or a resize.
      const follow = (): void => placeUnderFocus(popover);
      window.addEventListener("scroll", follow, true);
      window.addEventListener("resize", follow);
      this.stopFollowingPage = () => {
        window.removeEventListener("scroll", follow, true);
        window.removeEventListener("resize", follow);
      };
    }
    // The option the keys highlight comes into view, scrolling the list
    // alone.
    const list = popover.querySelector('[role="listbox"]');
    const option = list?.querySelector('[aria-selected="true"]');
    if (list != null && option != null) {
      const box = option.getBoundingClientRect();
      const view = list.getBoundingClientRect();
      list.scrollTop +=
        Math.min(box.top - view.top, 0) + Math.max(box.bottom - view.bottom, 0);
    }
  }

  /**
   * How far the focused field reaches past its resting line, kept on the
   * bar's root as a length, so the rows below it move down by as much and
   * the field never covers them.
   */
  private measureField(): void {
    const root = this.innerRoot as HTMLElement | null;
    const input = root?.querySelector<HTMLElement>(".ds.query-input");
    const field = input?.querySelector<HTMLElement>(":scope > .field");
    // Without ResizeObserver, the rows stay where they rest.
    if (
      root == null ||
      input == null ||
      field == null ||
      typeof ResizeObserver === "undefined" ||
      field === this.measuredField
    ) {
      return;
    }
    const measure = (): void => {
      const reach =
        field.getBoundingClientRect().height -
        input.getBoundingClientRect().height;
      root.style.setProperty(FIELD_OVERFLOW, `${Math.max(0, reach)}px`);
    };
    this.fieldObserver?.disconnect();
    this.fieldObserver = new ResizeObserver(measure);
    this.fieldObserver.observe(field);
    this.measuredField = field;
    measure();
  }
}

customElements.define("ds-data-views-query-bar", DataViewsQueryBar);
