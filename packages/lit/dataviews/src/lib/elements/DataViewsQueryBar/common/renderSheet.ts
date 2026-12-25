import type {
  QueryBarClause,
  QueryBarSheet,
  QueryBarSheetState,
} from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";
import renderButton from "../../../common/templates/renderButton.js";
import renderAddFilterWalk from "./renderAddFilterWalk.js";
import renderQueryChip from "./renderQueryChip.js";
import renderQueryChips from "./renderQueryChips.js";
import runInvokerFallback from "./runInvokerFallback.js";

const componentCssClassName = "ds data-views-query-bar-sheet";

/**
 * The control's id of "Clear all", for the focus to find the button that
 * takes its link's place.
 */
const CLEAR_ALL = "clear-all";

/**
 * One applied clause in the sheet, read-only: its parts are plain text, so
 * the chip's one tab stop is its remove control, or, before scripts run, a
 * link to where removing it leads. It carries its remove control's id, for
 * focus to find it.
 */
const renderSheetChip = (
  {
    id,
    label,
    removeId,
    removeLabel,
    removeHref,
    refusal,
    parts,
  }: QueryBarClause,
  scripted: boolean,
  onRemove: (id: string) => void,
): TemplateResult =>
  renderQueryChip({
    control: removeId,
    label,
    severity: refusal === null ? undefined : "error",
    prefix: `sheet-chip-${encodeURIComponent(id)}`,
    scripted,
    remove: {
      label: removeLabel,
      href: scripted ? undefined : (removeHref ?? undefined),
      onRemove: () => onRemove(id),
    },
    parts: parts.map((part) => ({
      kind: "segment" as const,
      key: part.id,
      text: part.shown,
      part: part.part,
      condition: part.condition ?? undefined,
      label: part.spoken ?? undefined,
      description: refusal ?? undefined,
    })),
  });

/**
 * The query bar's narrow form: the full-screen sheet its summary button
 * opens, a native modal dialog named by its title. It lists the clauses
 * that apply, each removable, and holds the full filters form; its footer
 * clears every filter, keeping the search, and closes it on a button that
 * reads the count of results. Its body is drawn while it is open once
 * scripts run, and always before they do.
 *
 * @param props - The sheet's machine and state, the words, the filters form
 * it holds, its own live region, and how it stands.
 * @returns The dialog.
 */
export default function renderSheet({
  id,
  sheet,
  state: { clauses, clearHref, resultsLabel, walk },
  messages,
  title,
  filters,
  filtersFormId,
  region,
  isOpen,
  hasHref,
  scripted,
  onClose,
}: {
  readonly id: string;
  readonly sheet: QueryBarSheet;
  readonly state: QueryBarSheetState;
  readonly messages: {
    readonly appliedFilters: string;
    readonly closeFilters: string;
    readonly clearAllFilters: string;
    readonly submitFilters: string;
    readonly addFilter: string;
    readonly goBack: string;
    readonly addClause: string;
  };
  readonly title: string;
  /** The filters form, drawn by its host; nothing where none is drawn. */
  readonly filters: TemplateResult | typeof nothing;
  /** The id of that form, which the footer's submit names before scripts. */
  readonly filtersFormId: string;
  /** The dialog's own live region, while it is open. */
  readonly region: TemplateResult | typeof nothing;
  readonly isOpen: boolean;
  readonly hasHref: boolean;
  readonly scripted: boolean;
  /** The dialog closed, by its buttons or by the platform. */
  readonly onClose: () => void;
}): TemplateResult {
  const titleId = `${id}-title`;
  const isBodyShown = isOpen || !scripted;
  return html`<dialog
    id=${id}
    aria-labelledby=${titleId}
    class=${componentCssClassName}
    data-control="sheet"
    @close=${onClose}
    @cancel=${(event: Event) => {
      // The dialog's close request, as from the back gesture, leaves "Add
      // filter" instead of the sheet while it is open.
      if (sheet.cancel()) event.preventDefault();
    }}
  >
    <div class="frame modal">
      <header class="header">
        <h2 id=${titleId} class="title">${title}</h2>
        ${renderButton({
          importance: "tertiary",
          icon: "close",
          ariaLabel: messages.closeFilters,
          commandFor: id,
          command: "close",
          onClick: runInvokerFallback,
        })}
      </header>
      ${
        isBodyShown
          ? html`<div class="body">
                ${
                  clauses.length === 0
                    ? nothing
                    : renderQueryChips({
                        className: "chips",
                        label: messages.appliedFilters,
                        chips: clauses.map((clause) => ({
                          key: clause.id,
                          chip: renderSheetChip(clause, scripted, sheet.remove),
                        })),
                      })
                }${
                  scripted
                    ? renderAddFilterWalk({ walk, sheet, messages })
                    : nothing
                }${filters}
              </div>
              <footer class="footer">
                ${
                  scripted
                    ? renderButton({
                        importance: "tertiary",
                        label: messages.clearAllFilters,
                        control: CLEAR_ALL,
                        onClick: sheet.clear,
                      })
                    : clearHref === null
                      ? nothing
                      : // Button's tertiary face, as the scripted route draws it.
                        html`<a
                          class="ds button tertiary"
                          data-control=${CLEAR_ALL}
                          href=${clearHref}
                          >${messages.clearAllFilters}</a
                        >`
                }${
                  hasHref && !scripted
                    ? renderButton({
                        type: "submit",
                        form: filtersFormId,
                        importance: "primary",
                        className: "results",
                        label: messages.submitFilters,
                      })
                    : renderButton({
                        importance: "primary",
                        className: "results",
                        label: resultsLabel,
                        commandFor: id,
                        command: "close",
                        onClick: runInvokerFallback,
                      })
                }
              </footer>`
          : nothing
      }${region}
    </div>
  </dialog>`;
}
