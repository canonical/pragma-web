import {
  type QueryBarSheetState,
  readKeyPress,
} from "@canonical/dataviews-core/bindings";
import { Button } from "@canonical/react-ds-global";
import { type KeyboardEvent, type ReactElement, useId } from "react";
import { useDataViewsValue } from "../../../../../../../../../hooks/index.js";
import { useDataViewsRoot } from "../../../../../../../hooks/index.js";
import { StepListbox } from "../StepListbox/index.js";
import type { AddFilterWalkProps } from "./types.js";
import "@canonical/styles-dataviews/pattern/DataViews/common/controls/DataViewsQueryBar/common/Sheet/common/AddFilterWalk/styles.css";

const componentCssClassName = "ds data-views-query-bar-add-filter-walk";

const readWalk = ({ walk }: QueryBarSheetState): QueryBarSheetState["walk"] =>
  walk;

/** The ids of the texts that describe a control, or none. */
const joinIds = (...ids: readonly (string | false)[]): string | undefined =>
  ids.filter(Boolean).join(" ") || undefined;

/**
 * The sheet's "Add filter": a button that walks field, operator and value
 * inside the sheet, one step at a time, and adds the filter once it is
 * complete. Each step is a listbox named by it; a typed value is a labelled
 * input with its format. The last step has an Add button. Back returns a
 * step, or leaves from the first; Escape leaves the walk, never the sheet.
 */
export default function AddFilterWalk({
  sheet,
  className,
  onKeyDown,
  ...rest
}: AddFilterWalkProps): ReactElement {
  const { messages } = useDataViewsRoot("DataViewsQueryBar");
  const walk = useDataViewsValue(sheet.state, { select: readWalk });
  const baseId = useId();
  const inputId = `${baseId}-input`;
  const formatId = `${baseId}-format`;
  const faultId = `${baseId}-invalid`;
  const isOpen = walk.step !== "closed";

  // A caller's own handler runs first, and can keep a key from the walk.
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    const target = event.target as HTMLElement;
    const isTaken = sheet.press(
      target.dataset["control"] ?? "",
      readKeyPress(
        event.nativeEvent,
        target instanceof HTMLInputElement ? target : null,
      ),
    );
    if (isTaken) event.preventDefault();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it hears the keys of the controls inside, which carry the roles
    <div
      {...rest}
      className={[componentCssClassName, isOpen && "open", className]
        .filter(Boolean)
        .join(" ")}
      onKeyDown={handleKeyDown}
    >
      {walk.step === "closed" ? (
        <Button
          type="button"
          importance="secondary"
          className="add"
          data-control={walk.id}
          onClick={sheet.startWalk}
        >
          {messages.addFilter}
        </Button>
      ) : (
        <>
          <div className="bar">
            <Button
              type="button"
              importance="tertiary"
              className="back"
              onClick={sheet.goBack}
            >
              {messages.goBack}
            </Button>
            <span className="step">{walk.label}</span>
          </div>
          {walk.kind === "list" ? (
            <StepListbox
              key={walk.step}
              list={walk}
              onChoose={sheet.choose}
              aria-describedby={joinIds(walk.fault !== null && faultId)}
            />
          ) : (
            <div className="typed">
              <label className="label" htmlFor={inputId}>
                {walk.inputLabel}
              </label>
              <input
                id={inputId}
                className="input"
                type="text"
                data-control={walk.id}
                value={walk.value}
                placeholder={walk.template ?? undefined}
                aria-invalid={walk.fault === null ? undefined : true}
                aria-describedby={joinIds(
                  walk.format !== null && formatId,
                  walk.fault !== null && faultId,
                )}
                onChange={(event) => sheet.type(event.target.value)}
              />
              {walk.format !== null && (
                <span id={formatId} className="format">
                  {walk.format}
                </span>
              )}
            </div>
          )}
          {walk.fault !== null && (
            <span id={faultId} className="invalid">
              {walk.fault}
            </span>
          )}
          {walk.step === "value" && (
            <Button
              type="button"
              importance="primary"
              className="commit"
              onClick={sheet.add}
            >
              {messages.addClause}
            </Button>
          )}
        </>
      )}
    </div>
  );
}
