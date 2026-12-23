import type { SavedViews as Views } from "@canonical/dataviews-core";
import {
  assertInvariant,
  describeViewStatus,
  type ViewOutcome,
} from "@canonical/dataviews-core/bindings";
import { moveFocus } from "@canonical/dataviews-core/focus";
import { html, nothing } from "lit";
import { customElement } from "lit/decorators.js";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import DataViewsValueController from "../controllers/DataViewsValueController.js";
import flag from "../directives/flag.js";
import ProviderElement from "../ProviderElement.js";

/** Nothing can hold the focus there now. */
const isStranded = (element: Element): boolean =>
  !element.isConnected ||
  element.matches(":disabled, dialog:not([open]) *");

/** The saved views: which is open, and what can be done with it. */
@customElement("ds-data-views-saved-views")
export default class SavedViews extends ProviderElement {
  private readonly state = new DataViewsValueController(
    this,
    () => this.source?.views?.state,
  );
  private readonly preferences = new DataViewsValueController(
    this,
    () => this.source?.store.preferences.state,
    { select: ({ presentationReason }) => presentationReason },
  );
  private following:
    | { readonly views: Views; readonly stop: () => void }
    | undefined;
  /** What had the focus last, until it goes elsewhere. */
  private focused: Element | null = null;
  /** The command that opened a dialog, which gets the focus back. */
  private opener: string | null = null;

  private get views(): Views {
    return assertInvariant(
      this.source?.views,
      "saved views need a provider with a view store",
    );
  }

  protected override firstUpdated(): void {
    super.firstUpdated();
    this.renderRoot.addEventListener("focusin", ({ target }) => {
      this.focused = target as Element;
    });
    this.renderRoot.addEventListener("focusout", (event) => {
      // To nowhere: its control may be the one going away.
      if ((event as FocusEvent).relatedTarget !== null) {
        this.focused = null;
      }
    });
  }

  protected override updated(): void {
    super.updated();
    const views = this.source?.views;
    if (views !== this.following?.views && this.isConnected) {
      this.following?.stop();
      this.following = views ? { views, stop: views.observe() } : undefined;
    }
    this.rescueFocus();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.following?.stop();
    this.following = undefined;
  }

  /** Once a command has settled: the command that asked, or the picker. */
  private rescueFocus(): void {
    const { focused } = this;
    if (
      this.state.value?.command?.status === "pending" ||
      focused === null ||
      !isStranded(focused)
    ) {
      return;
    }
    this.focused = null;
    const ids = [this.opener, "view", "retry"].filter((id) => id !== null);
    this.opener = null;
    moveFocus(this, { kind: "first", ids });
  }

  private readonly handleClose = (event: Event): void => {
    const dialog = event.currentTarget as HTMLDialogElement;
    dialog.querySelector("form")?.reset();
    this.refuse(dialog, "");
    this.requestUpdate();
  };

  /** Say why a name was refused, on its input. */
  private refuse(dialog: Element, reason: string): void {
    const input = dialog.querySelector("input");
    const error = dialog.querySelector(".error");
    if (input !== null && error !== null) {
      input.setCustomValidity(reason);
      error.textContent = reason;
    }
  }

  private renderNameDialog({
    id,
    label,
    submit,
    initial,
    isPending,
    answer,
  }: {
    readonly id: string;
    readonly label: string;
    readonly submit: string;
    readonly initial: string;
    readonly isPending: boolean;
    readonly answer: (name: string) => Promise<ViewOutcome>;
  }): unknown {
    const { messages } = assertInvariant(this.scope, "a drawn part's scope");
    const handleSubmit = async (event: SubmitEvent): Promise<void> => {
      event.preventDefault();
      const form = event.currentTarget as HTMLFormElement;
      const dialog = assertInvariant(form.closest("dialog"), "its dialog");
      const input = assertInvariant(form.querySelector("input"), "its input");
      const outcome = await answer(input.value);
      // An answer after Cancel is to a question no longer asked.
      if (!dialog.open) {
        return;
      }
      if (outcome.status === "saved") {
        dialog.close();
      } else if (outcome.status === "invalid") {
        this.refuse(dialog, messages.viewNameRefused(outcome.reason));
        input.reportValidity();
        input.focus();
      }
    };
    return html`<dialog id=${id} aria-label=${label} @close=${this.handleClose}>
      <form aria-label=${label} @submit=${handleSubmit}>
        <label for=${`${id}-name`}>${messages.viewName}</label>
        <input
          id=${`${id}-name`}
          value=${initial}
          required
          pattern=".*\\S.*"
          aria-describedby=${`${id}-error`}
          @input=${({ currentTarget }: Event) =>
            this.refuse(
              assertInvariant(
                (currentTarget as Element).closest("dialog"),
                "its dialog",
              ),
              "",
            )}
        />
        <p id=${`${id}-error`} class="error"></p>
        <button type="submit" ?disabled=${isPending}>${submit}</button>
        <button type="button" commandfor=${id} command="close">${messages.cancel}</button>
      </form>
    </dialog>`;
  }

  override render(): unknown {
    const { scope } = this;
    if (scope === undefined) {
      return undefined;
    }
    const { messages, provider } = scope;
    const { views } = this;
    const { command, current, listing, modified, unreadable, ...state } =
      views.state.get();
    const label = messages.savedViews;
    if (listing.status === "idle") {
      // Lit draws no binding inside a noscript element, so it is shown until
      // scripts run.
      return html`<fieldset aria-label=${label}><p ?hidden=${this.hydrated}>${messages.viewsUnscripted}</p></fieldset>`;
    }
    const reason = this.preferences.value ?? null;
    const isPending = command?.status === "pending";
    const isListed = listing.status === "ready";
    const isConflicted =
      command?.status === "settled" &&
      command.command === "save" &&
      command.outcome.status === "conflict";
    const isUnchanged = isPending || current === null || !modified;
    const renderOpener = (id: string, text: string, disabled: boolean) =>
      html`<button
        type="button"
        data-control=${`open-${id}`}
        commandfor=${id}
        command="show-modal"
        ?disabled=${disabled}
        @click=${() => {
          this.opener = `open-${id}`;
        }}
      >${text}</button>`;
    return html`<fieldset aria-label=${label}>
      <label for="view">${messages.view}</label>
      <select
        id="view"
        data-control="view"
        ?disabled=${!isListed}
        aria-describedby=${modified ? "modified" : nothing}
        .value=${live(current?.id ?? "")}
        @change=${({ target }: Event) => views.open((target as HTMLSelectElement).value)}
      >
        ${current === null ? html`<option value="" disabled .selected=${flag(true)}>${messages.viewNone}</option>` : nothing}
        ${repeat(
          state.views,
          ({ id }) => id,
          ({ id, name }) =>
            html`<option value=${id} .selected=${flag(id === current?.id)}>${name}</option>`,
        )}
      </select>
      ${modified ? html`<span id="modified">${messages.viewModified}</span>` : nothing}
      <button type="button" ?disabled=${isUnchanged} @click=${() => views.save()}>${isConflicted ? messages.overwriteView : messages.saveView}</button>
      <button type="button" ?disabled=${isUnchanged} @click=${() => views.revert()}>${isConflicted ? messages.discardViewChanges : messages.revertView}</button>
      ${renderOpener("save-as", messages.saveViewAs, isPending || !isListed)}
      ${renderOpener("rename", messages.renameView, isPending || current === null || !isListed)}
      ${renderOpener("remove", messages.deleteView, isPending || current === null)}
      ${
        listing.status === "failed" || reason !== null
          ? html`<button
              type="button"
              data-control="retry"
              @click=${() => {
                views.refresh();
                provider.store.preferences.refresh();
              }}
            >${messages.refreshViews}</button>`
          : nothing
      }
      ${this.renderNameDialog({
        id: "save-as",
        label: messages.saveAsForm,
        submit: messages.submitSaveAs,
        initial: "",
        isPending,
        answer: views.saveAs,
      })}
      ${repeat(
        current === null ? [] : [current],
        ({ id }) => id,
        ({ name }) => html`${this.renderNameDialog({
          id: "rename",
          label: messages.renameForm(name),
          submit: messages.submitRename,
          initial: name,
          isPending,
          answer: views.rename,
        })}<dialog id="remove" aria-labelledby="question" @close=${this.handleClose}>
          <p id="question">${messages.deleteForm(name)}</p>
          <button type="button" commandfor="remove" command="close">${messages.cancel}</button>
          <button
            type="button"
            ?disabled=${isPending}
            @click=${async () => {
              const { status } = await views.remove();
              if (status !== "removed") {
                this.renderRoot
                  .querySelector<HTMLDialogElement>("#remove")
                  ?.close();
              }
            }}
          >${messages.submitDelete}</button>
        </dialog>`,
      )}
      <p role="status">${describeViewStatus(command, modified, messages)}</p>
      <div role="status">
        ${listing.status === "pending" ? html`<p>${messages.viewsPending}</p>` : nothing}
        ${listing.status === "failed" ? html`<p>${messages.viewsUnavailable(listing.reason)}</p>` : nothing}
        ${unreadable.length > 0 ? html`<p>${messages.viewsUnreadable(unreadable.length)}</p>` : nothing}
        ${reason === null ? nothing : html`<p>${messages.presentationUnsaved(reason)}</p>`}
      </div>
    </fieldset>`;
  }
}
