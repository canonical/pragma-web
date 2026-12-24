import {
  createViewControls,
  type ViewControls,
} from "@canonical/dataviews-core/bindings";
import { Button } from "@canonical/react-ds-global";
import { SelectInput } from "@canonical/react-ds-global-form";
import {
  type ReactElement,
  type SyntheticEvent,
  useCallback,
  useId,
  useRef,
} from "react";
import {
  useDataViewsValue,
  useFocusReport,
  useFocusRequest,
  useMachine,
  useMergedRef,
} from "../../../../../hooks/index.js";
import { useDataViewsRoot } from "../../../hooks/index.js";
import { DeleteConfirm, NameForm } from "./common/index.js";
import type { DataViewsSavedViewsProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsSavedViews/styles.css";

const componentCssClassName = "ds data-views-saved-views";

/** The controls' machine takes no config: one identity for none. */
const NO_CONFIG = Object.freeze({});

/**
 * The collection's saved views: which view is open, whether the query has moved
 * from it, and the way to switch, save, save as, rename and delete. Reads the
 * root provider's view store, and throws without one.
 *
 * Without JavaScript it says only that the views are unavailable; a link to a
 * query still works. After a conflict the stored view is the open one: Save
 * overwrites it, and Revert discards the changes. A name that is empty, only
 * spaces or another view's is refused beside its input, before anything is
 * written, and Delete asks first. It also says when the arrangement is not being
 * saved.
 *
 * @note Impure: observes the provider's views from an effect, and moves the
 * focus in a layout effect, as a dialog closes or a control is disabled.
 *
 * `import { DataViewsSavedViews } from "@canonical/dataviews-react";`
 *
 * @implements ds:apps.subcomponent.data_views-saved_views
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function DataViewsSavedViews({
  label,
  className,
  ref,
  ...rest
}: DataViewsSavedViewsProps): ReactElement {
  const scope = useDataViewsRoot("DataViewsSavedViews");
  const { messages } = scope;
  const controls = useMachine(createViewControls, scope, NO_CONFIG);
  const state = useDataViewsValue(controls.state);
  const { picker, actions, dialogs, pending } = state;
  const root = useRef<HTMLElement | null>(null);
  const watchFocus = useFocusReport(controls);
  // The part's own reference, merged with a caller's, so neither is dropped.
  const attachRoot = useCallback(
    (element: HTMLFieldSetElement) => {
      root.current = element;
      const stop = watchFocus(element);
      return () => {
        stop();
        root.current = null;
      };
    },
    [watchFocus],
  );
  const attach = useMergedRef(attachRoot, { ref });
  useFocusRequest(root, controls, { onlyIfLost: true });
  const baseId = useId();
  const pickerId = `${baseId}-view`;
  const noteId = `${baseId}-modified`;
  /** Chromium tells of a close late: the dialog may be open again by then. */
  const createCloseHandler =
    (id: Parameters<ViewControls["close"]>[0]) =>
    ({ currentTarget }: SyntheticEvent<HTMLDialogElement>): void => {
      if (!currentTarget.open) controls.close(id);
    };

  return (
    // The fieldset is the group: its controls under the name the label
    // gives it, with no legend drawn.
    <fieldset
      {...rest}
      ref={attach}
      aria-label={label ?? messages.savedViews}
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
    >
      {state.idle ? (
        <noscript>
          <p className="unavailable">{messages.viewsUnscripted}</p>
        </noscript>
      ) : (
        <>
          <div className="controls" aria-busy={state.busy}>
            <div className="picker">
              <label htmlFor={pickerId} className="label">
                {messages.view}
              </label>
              <SelectInput
                id={pickerId}
                data-control={picker.id}
                options={picker.options}
                value={picker.value}
                disabled={picker.disabled}
                aria-describedby={picker.note === null ? undefined : noteId}
                onChange={(event) => {
                  controls.open(event.target.value);
                }}
              />
              {picker.note === null ? null : (
                <span id={noteId} className="modified">
                  {picker.note}
                </span>
              )}
            </div>
            <div className="commands">
              {actions.map(({ id, label: text, disabled, opensDialog }) => (
                <Button
                  key={id}
                  type="button"
                  data-control={id}
                  disabled={disabled}
                  {...(opensDialog
                    ? { commandfor: `${baseId}-${id}`, command: "show-modal" }
                    : {})}
                  onClick={() => {
                    controls.choose(id);
                  }}
                >
                  {text}
                </Button>
              ))}
            </div>
          </div>
          <NameForm
            id={`${baseId}-${dialogs.saveAs.id}`}
            label={dialogs.saveAs.title}
            submit={dialogs.saveAs.submit}
            submitId={dialogs.saveAs.submitId}
            nameLabel={messages.viewName}
            cancel={messages.cancel}
            name={dialogs.saveAs.name}
            refusal={dialogs.saveAs.refusal}
            open={dialogs.saveAs.open}
            pending={pending}
            onRename={controls.type}
            onAnswer={controls.submit}
            onClose={createCloseHandler(dialogs.saveAs.id)}
          />
          {dialogs.rename === null ? null : (
            <NameForm
              id={`${baseId}-${dialogs.rename.id}`}
              label={dialogs.rename.title}
              submit={dialogs.rename.submit}
              submitId={dialogs.rename.submitId}
              nameLabel={messages.viewName}
              cancel={messages.cancel}
              name={dialogs.rename.name}
              refusal={dialogs.rename.refusal}
              open={dialogs.rename.open}
              pending={pending}
              onRename={controls.type}
              onAnswer={controls.submit}
              onClose={createCloseHandler(dialogs.rename.id)}
            />
          )}
          {dialogs.remove === null ? null : (
            <DeleteConfirm
              id={`${baseId}-${dialogs.remove.id}`}
              question={dialogs.remove.title}
              submit={dialogs.remove.submit}
              cancel={messages.cancel}
              open={dialogs.remove.open}
              pending={pending}
              onAnswer={controls.submit}
              onClose={createCloseHandler(dialogs.remove.id)}
            />
          )}
          <p role="status" className="status">
            {state.status}
          </p>
          <div role="status" className="notices">
            {state.notices.map((notice) => (
              <p key={notice}>{notice}</p>
            ))}
          </div>
        </>
      )}
    </fieldset>
  );
}
