import {
  createViewControls,
  type ViewControls,
  type ViewControlsState,
} from "@canonical/dataviews-core/bindings";
import {
  nothing,
  type PropertyValues,
  type TemplateResult,
  unsafeCSS,
} from "lit";
import { property } from "lit/decorators.js";
import { html, unsafeStatic } from "lit/static-html.js";
import type { RootValue } from "../../common/context/types.js";
import FocusWatchController from "../../common/controllers/FocusWatchController.js";
import MachineController from "../../common/controllers/MachineController.js";
import RootedElement from "../../common/elements/RootedElement.js";
import {
  BASE,
  BUTTON,
  DATA_VIEWS_SAVED_VIEWS,
  ICON,
  INPUT_FRAME,
  LAYERS,
  SELECT_INPUT,
  TEXT_INPUT,
} from "../../common/styles/constants.js";
import renderButton from "../../common/templates/renderButton.js";
import renderFlag from "../../common/templates/renderFlag.js";
import renderIcon from "../../common/templates/renderIcon.js";
import renderDeleteConfirm from "./common/renderDeleteConfirm.js";
import renderNameForm from "./common/renderNameForm.js";
import hostSheet from "./styles.css?inline";
import type { DataViewsSavedViewsProps } from "./types.js";

const componentCssClassName = "ds data-views-saved-views";

/** The controls' machine takes no configuration: one identity for none. */
const NO_CONFIG = {};

type DialogId = Parameters<ViewControls["close"]>[0];

/** Text as markup spells it, for words written into a template's own text. */
const escapeText = (text: string): string =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/**
 * The saved views: which view is open, whether the query has moved from it,
 * and the way to switch, save, save as, rename and delete. It reads the
 * root provider's view store.
 *
 * Without scripts it says only that the views are unavailable; a link to a
 * query still works. After a conflict the stored view is the open one: Save
 * overwrites it, and Revert discards the changes. A name that is empty, only
 * spaces or another view's is refused beside its input, before anything is
 * written, and Delete asks first. It also says when the arrangement is not
 * being saved.
 *
 * Outside a root it draws nothing and says so once in the browser's console; on
 * the server it throws. Over a provider given no `views` it throws when it
 * draws.
 *
 * `import "@canonical/dataviews-lit/DataViewsSavedViews";`
 *
 * @implements ds:apps.subcomponent.data_views-saved_views
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default class DataViewsSavedViews
  extends RootedElement
  implements DataViewsSavedViewsProps
{
  static override readonly styles = [
    LAYERS,
    ...BASE,
    BUTTON,
    ICON,
    INPUT_FRAME,
    SELECT_INPUT,
    TEXT_INPUT,
    ...DATA_VIEWS_SAVED_VIEWS,
    unsafeCSS(hostSheet),
  ];

  /**
   * The group's accessible name; the messages' `savedViews` by default.
   * Attribute `label`.
   */
  @property()
  label: string | undefined;

  /** The refusal each name dialog last reported, by the dialog's id. */
  private readonly reported = new Map<string, string | null>();
  private readonly controls: MachineController<object, ViewControls>;

  constructor() {
    super();
    // Before the machine's own controller: a dialog that no longer stands
    // open is closed before focus moves.
    this.addController({ hostUpdated: () => this.closeDialogs() });
    this.controls = new MachineController(
      this,
      (scope: RootValue): ViewControls => createViewControls(scope),
      {
        scope: () => this.scope,
        config: () => NO_CONFIG,
        part: () => this.innerRoot,
        isScripted: () => this.scripted,
        // Focus moves only where a closed dialog or a disabled button lost it.
        onlyIfLost: true,
      },
    );
    new FocusWatchController(this, () => this.innerRoot, {
      arrive: (id) => this.controls.machine?.arrive(id),
      leave: () => this.controls.machine?.leave(),
    });
  }

  /**
   * @throws Where the root's provider was given no views.
   */
  protected override render(): TemplateResult | typeof nothing {
    const { scope } = this;
    const { machine } = this.controls;
    if (scope === undefined || machine === undefined) {
      return nothing;
    }
    const { messages } = scope;
    const state = machine.state.get();
    // The fieldset is the group: its controls under the name the label
    // gives it, with no legend drawn.
    return html`<fieldset
      class=${componentCssClassName}
      aria-label=${this.label ?? messages.savedViews}
    >${
      // The drawing that takes over a server's page is the server's, though
      // another part may have started the views by then.
      state.idle || !this.scripted
        ? // What a page shows only while it runs no script takes no part of a
          // template: a browser that runs scripts reads it as plain text.
          html`<noscript><p class="unavailable">${unsafeStatic(
            escapeText(messages.viewsUnscripted),
          )}</p></noscript>`
        : this.renderViews(scope, machine, state)
    }</fieldset>`;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    this.reportRefusals();
  }

  private renderViews(
    { messages }: RootValue,
    machine: ViewControls,
    state: ViewControlsState,
  ): TemplateResult {
    const { picker, actions, dialogs, pending } = state;
    /** Chromium tells of a close late: the dialog may be open again by then. */
    const close =
      (id: DialogId) =>
      ({ currentTarget }: Event): void => {
        if (!(currentTarget as HTMLDialogElement).open) {
          machine.close(id);
        }
      };
    const answers = {
      cancel: messages.cancel,
      pending,
      onAnswer: machine.submit,
    };
    const names = {
      ...answers,
      nameLabel: messages.viewName,
      onRename: machine.type,
    };
    return html`<div class="controls" aria-busy=${String(state.busy)}
        ><div class="picker"
          ><label for="view" class="label">${messages.view}</label
          ><div class="ds input select chrome"
            ><select
              id="view"
              class="p"
              data-control=${picker.id}
              ?disabled=${picker.disabled}
              aria-describedby=${picker.note === null ? nothing : "modified"}
              @change=${({ target }: Event) =>
                machine.open((target as HTMLSelectElement).value)}
              >${picker.options.map(
                ({ value, label, disabled }) =>
                  html`<option
                    value=${value}
                    ?disabled=${disabled}
                    .selected=${renderFlag(value === picker.value)}
                    >${label}</option
                  >`,
              )}</select
            >${renderIcon("chevron-down", { className: "chevron" })}</div
          >${
            picker.note === null
              ? nothing
              : html`<span id="modified" class="modified">${picker.note}</span>`
          }</div
        ><div class="commands"
          >${actions.map(({ id, label, disabled, opensDialog }) =>
            renderButton({
              importance: "primary",
              control: id,
              label,
              disabled,
              // The platform opens the dialog: the machine is told as of any
              // other press.
              commandFor: opensDialog ? id : undefined,
              command: opensDialog ? "show-modal" : undefined,
              onClick: () => machine.choose(id),
            }),
          )}</div
        ></div
      >${renderNameForm({
        ...names,
        dialog: dialogs.saveAs,
        onClose: close(dialogs.saveAs.id),
      })}${
        dialogs.rename === null
          ? nothing
          : renderNameForm({
              ...names,
              dialog: dialogs.rename,
              onClose: close(dialogs.rename.id),
            })
      }${
        dialogs.remove === null
          ? nothing
          : renderDeleteConfirm({
              ...answers,
              dialog: dialogs.remove,
              onClose: close(dialogs.remove.id),
            })
      }<p role="status" class="status">${state.status}</p
      ><div role="status" class="notices"
        >${state.notices.map((notice) => html`<p>${notice}</p>`)}</div
      >`;
  }

  /** The dialogs of the state drawn, each under its id. */
  private listDialogs(): readonly {
    readonly id: string;
    readonly open: boolean;
    readonly refusal: string | null;
  }[] {
    const dialogs = this.controls.machine?.state.get().dialogs;
    if (dialogs === undefined) {
      return [];
    }
    return [dialogs.saveAs, dialogs.rename, dialogs.remove].flatMap((dialog) =>
      dialog === null ? [] : [{ refusal: null, ...dialog }],
    );
  }

  private findDialog(id: string): HTMLDialogElement | undefined {
    return [...this.renderRoot.querySelectorAll("dialog")].find(
      (dialog) => dialog.id === id,
    );
  }

  /**
   * The platform opens a dialog, and closes it on Escape and by its cancel
   * button: the machine closes it otherwise, as its answer is taken.
   */
  private closeDialogs(): void {
    for (const { id, open } of this.listDialogs()) {
      const dialog = this.findDialog(id);
      if (!open && dialog?.open === true) {
        dialog.close();
      }
    }
  }

  /**
   * A refused name is the input's own validity: set, reported, which takes
   * the focus in every engine that shows a bubble, and focused for the ones
   * that do not.
   */
  private reportRefusals(): void {
    for (const { id, refusal } of this.listDialogs()) {
      const input = this.findDialog(id)?.querySelector("input");
      if (input == null || this.reported.get(id) === refusal) {
        continue;
      }
      this.reported.set(id, refusal);
      input.setCustomValidity(refusal ?? "");
      if (refusal !== null) {
        input.reportValidity();
        input.focus();
      }
    }
  }
}

customElements.define("ds-data-views-saved-views", DataViewsSavedViews);
