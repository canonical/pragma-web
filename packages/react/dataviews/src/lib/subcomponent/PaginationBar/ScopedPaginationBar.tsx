import {
  areListsEqual,
  type PaginationView,
  QUERY_KEYS,
  readPagination,
} from "@canonical/dataviews-core/bindings";
import { Button } from "@canonical/react-ds-global";
import { SelectInput } from "@canonical/react-ds-global-form";
import { type ReactElement, useEffect, useId, useMemo } from "react";
import {
  useDataViewsValue,
  useFocusRescue,
  useHydrationFocusHandoff,
  useIsHydrated,
  useRedrawOnDestinationInputs,
  useStableValue,
} from "../../hooks/index.js";
import { interceptSubmit } from "../../utils/index.js";
import { PageControl } from "./common/index.js";
import type { ScopedPaginationBarProps } from "./types.js";
import "@canonical/styles-dataviews/subcomponent/PaginationBar/styles.css";

const componentCssClassName = "ds data-table-pagination-bar";

const listSizeOptions = (values: readonly number[]) =>
  values.map((value) => ({ value: String(value), label: String(value) }));

/** Whether two lists offer the same pages. */
const arePagesEqual = (a: readonly number[], b: readonly number[]): boolean =>
  areListsEqual(a, b, Object.is);

/** The ways to another page, in drawn order, each with its icon. */
const MOVES = [
  { name: "first", icon: "skip-to-start" },
  { name: "previous", icon: "chevron-left" },
  { name: "next", icon: "chevron-right" },
  { name: "last", icon: "skip-to-end" },
] as const;

/** The hidden controls of one of the bar's GET forms. */
const renderHiddenFields = (
  fields: NonNullable<PaginationView["forms"]>["page"] = [],
): ReactElement[] =>
  fields.map((field) => (
    <input
      key={field.key}
      type="hidden"
      name={field.name}
      value={field.value}
    />
  ));

/**
 * The pagination bar within its UI scope, with its words and names supplied
 * resolved: what DataViewsPagination renders. Never exported from the package.
 *
 * @note Impure: observes the provider while mounted, moves a submit's focus
 * to its form's select as scripts take over, and moves the navigation's
 * stranded focus to the page select.
 */
export default function ScopedPaginationBar({
  provider,
  messages,
  names,
  label,
  sizes,
  LinkComponent = "a",
  className,
  ...rest
}: ScopedPaginationBarProps): ReactElement {
  // Observed for as long as the bar is mounted: a standalone bar is a mount
  // that reads the provider, and the ref-count makes a bar inside a root
  // that already observes cost nothing.
  useEffect(() => provider.observe(), [provider]);
  // What the core reads the bar from: the bar redraws when any of it moves,
  // the open view and the address's other parameters included.
  useDataViewsValue(provider.store.query.state);
  useDataViewsValue(provider.store.result.state);
  useRedrawOnDestinationInputs(provider);
  const {
    summary,
    page,
    pageCountLabel,
    size,
    sizeOptions,
    moves,
    forms,
    pageOptions: listed,
  } = readPagination({ provider, messages, names }, sizes);
  const baseId = useId();
  const hydrated = useIsHydrated();
  const sizeId = `${baseId}-size`;
  const totalId = `${baseId}-total`;
  // The GET forms need a destination; without one, scripts alone page.
  const linked = forms !== null;
  /** One of the bar's forms: a GET form where it leads anywhere. */
  const readFormProps = (name: string) => ({
    method: linked ? "get" : undefined,
    className: linked ? name : `${name} scripted`,
    onSubmit: interceptSubmit,
  });

  // Built once per list of pages: the bar redraws on every one of the
  // collection's publications, and the list is as long as the collection.
  const pages = useStableValue(listed, arePagesEqual);
  const pageOptions = useMemo(() => listSizeOptions(pages), [pages]);

  // The stylesheet hides each form's submit once hydrated: its focus goes to
  // the select it submits, or the reader who tabbed to it is left on nothing.
  const { outgoing: sizeSubmit, successor: sizeSelect } =
    useHydrationFocusHandoff<HTMLButtonElement, HTMLSelectElement>(hydrated);
  const { outgoing: pageSubmit, successor: pageSelect } =
    useHydrationFocusHandoff<HTMLButtonElement, HTMLSelectElement>(hydrated);
  // A navigation control disabled or replaced under the focus hands it to
  // the page select. Tracked on the navigation group, where focus events
  // reach it from any control — a router's own link included.
  const trackFocus = useFocusRescue(pageSelect);

  return (
    <nav
      {...rest}
      aria-label={label ?? messages.pagination}
      className={[componentCssClassName, "dense", className]
        .filter(Boolean)
        .join(" ")}
      data-hydrated={hydrated ? "" : undefined}
    >
      <div className="sizing">
        <form {...readFormProps("page-size")}>
          <label htmlFor={sizeId}>
            {messages.rowsPerPage({ noun: names.noun })}
          </label>
          <SelectInput
            ref={sizeSelect}
            id={sizeId}
            name={linked ? QUERY_KEYS.size : undefined}
            value={String(size)}
            options={listSizeOptions(sizeOptions)}
            onChange={(event) => {
              // A new page size is a new window: the old page number counted
              // rows of a different size, so it cannot survive the change.
              provider.store.query.navigateWindow({
                page: 1,
                size: Number(event.target.value),
                cursor: null,
              });
            }}
          />
          {/* The size is the select's, and the page is left to default: a
              new size is a new window, so the old page cannot survive it. */}
          {renderHiddenFields(forms?.size)}
          {linked && (
            <Button
              ref={sizeSubmit}
              type="submit"
              importance="secondary"
              className="submit"
            >
              {messages.submitPageSize}
            </Button>
          )}
        </form>
        <span className="divider" />
        <span role="status" className="summary">
          {summary}
        </span>
      </div>
      <div className="paging">
        <form {...readFormProps("page")}>
          <SelectInput
            ref={pageSelect}
            name={linked ? QUERY_KEYS.page : undefined}
            aria-label={messages.page}
            aria-describedby={pageCountLabel === null ? undefined : totalId}
            value={String(page)}
            options={pageOptions}
            onChange={(event) => {
              provider.store.query.navigateWindow({
                page: Number(event.target.value),
                cursor: null,
              });
            }}
          />
          {pageCountLabel === null ? null : (
            <span id={totalId} className="total">
              {pageCountLabel}
            </span>
          )}
          {renderHiddenFields(forms?.page)}
          {linked && (
            <Button
              ref={pageSubmit}
              type="submit"
              importance="secondary"
              className="submit"
            >
              {messages.submitPage}
            </Button>
          )}
        </form>
        <span className="divider" />
        <div className="navigation" {...trackFocus}>
          {MOVES.map(({ name, icon }) => {
            const { label: way, reachable, window, href } = moves[name];
            return (
              <PageControl
                key={name}
                LinkComponent={LinkComponent}
                icon={icon}
                className={name}
                label={way}
                destination={href}
                reachable={reachable}
                onNavigate={() => {
                  provider.store.query.navigateWindow(window);
                }}
              />
            );
          })}
        </div>
      </div>
    </nav>
  );
}
