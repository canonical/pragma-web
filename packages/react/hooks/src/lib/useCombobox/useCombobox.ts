import {
  CLOSED_COMBOBOX,
  type ComboboxEvent,
  describeCombobox,
  type ListOption,
  reduceCombobox,
} from "@canonical/ds-utils";
import {
  type MouseEvent,
  type SyntheticEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { UseComboboxProps, UseComboboxResult } from "./types.js";

const subscribeToNothing = () => () => {};

/** Read whether scripts run here: not on the server, nor while hydrating. */
const useIsHydrated = (): boolean =>
  useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );

/** Run the caller's handler, then ours unless it prevented the event. */
const chainHandlers =
  <TEvent extends SyntheticEvent>(
    theirs: ((event: TEvent) => void) | undefined,
    ours: (event: TEvent) => void,
  ) =>
  (event: TEvent): void => {
    theirs?.(event);
    if (!event.defaultPrevented) ours(event);
  };

/** Whether the field's value cannot change, by itself or by its fieldset. */
const isLocked = (field: HTMLInputElement): boolean =>
  field.readOnly || field.matches(":disabled");

const getRoot = (element: Element): Document | ShadowRoot =>
  element.getRootNode() as Document | ShadowRoot;

/**
 * Make a text field and a list of options into a combobox.
 *
 * The hook holds whether the list is open and which option is active. The
 * caller holds the text, the options that match it, and those selected.
 *
 * ```tsx
 * const combobox = useCombobox(matches, (city) => setText(city.name));
 *
 * <input
 *   {...combobox.getInputProps({
 *     value: text,
 *     onChange: (event) => setText(event.target.value),
 *     onBlur: combobox.close,
 *   })}
 * />
 * <ul {...combobox.getListProps({ "aria-label": "Cities", hidden: !combobox.isOpen })}>
 *   {matches.map((city) => (
 *     <li key={city.id} {...combobox.getOptionProps(city)}>{city.name}</li>
 *   ))}
 * </ul>
 * ```
 *
 * - Focus stays in the field. The keys are those of `reduceCombobox`.
 * - The list does not close when the field loses focus: pass `close` as the
 *   field's `onBlur`, unless buttons beside the list can take focus.
 * - A caller's handler runs first, and `preventDefault` stops the hook's own.
 * - A field that is read-only or disabled ignores keys and clicks. Call
 *   `close` when you make it so while the list may be open.
 * - The active option scrolls into view when a key makes it so.
 * - Options in groups need an element with `role="group"` and a label around
 *   each group. The hook takes the options of all groups in one array.
 * - An option with `isAction` does something to the list, such as folding a
 *   group. Choosing it calls `onChoose` too, and leaves the list open on it.
 *   The first Down or Up passes over it, unless there is nothing else.
 * - Before hydration, the elements carry only the caller's own props.
 *
 * @param props - The options, the function called with the one chosen, and
 *   optionally which read as selected and whether several can be
 * @returns The state, the props for the elements, and `open` and `close`
 *
 * @experimental Names may change until the first components adopt this surface.
 */
export default function useCombobox<TOption extends ListOption>(
  ...[
    options,
    onChoose,
    { selected, isMultiple } = {},
  ]: UseComboboxProps<TOption>
): UseComboboxResult<TOption> {
  const listId = useId();
  const isHydrated = useIsHydrated();
  const [state, setState] = useState(CLOSED_COMBOBOX);
  // What the last event left, which a render may not show yet.
  const latestState = useRef(state);
  // Where to look for the active option, set by a key that changed it. One
  // that the pointer reached is in view already.
  const scrollRoot = useRef<Document | ShadowRoot | null>(null);

  const list = { options, selected, isMultiple };
  const attributes = describeCombobox(state, list, listId);
  const activeElementId = attributes.input["aria-activedescendant"];

  const findOption = (elementId: string | undefined): TOption | undefined =>
    options.find((option) => attributes.readOption(option).id === elementId);

  const send = (event: ComboboxEvent): boolean => {
    const step = reduceCombobox(latestState.current, event, list);
    latestState.current = step.state;
    setState(step.state);
    const chosen = options.find(({ id }) => id === step.chosenId);
    if (chosen !== undefined) onChoose(chosen);
    return step.isTaken;
  };

  const findEventOption = (event: MouseEvent): TOption | undefined =>
    findOption((event.target as Element).closest('[role="option"]')?.id);

  // No dependency array: every render drops the root, so that a key which left
  // the active option as it was drawn does not make the pointer scroll later.
  useEffect(() => {
    const root = scrollRoot.current;
    scrollRoot.current = null;
    if (activeElementId === undefined) return;
    // jsdom has no scrollIntoView.
    root
      ?.getElementById(activeElementId)
      ?.scrollIntoView?.({ block: "nearest" });
  });

  return {
    isOpen: state.isOpen,
    activeOption: findOption(activeElementId) ?? null,
    open: () => void send({ type: "open" }),
    close: () => void send({ type: "close" }),
    getInputProps: (props = {}) => ({
      ...(isHydrated && { autoComplete: "off" }),
      ...props,
      ...(isHydrated && attributes.input),
      onChange: chainHandlers(props.onChange, () => {
        send({ type: "edit" });
      }),
      onClick: chainHandlers(props.onClick, (event) => {
        if (!isLocked(event.currentTarget)) send({ type: "open" });
      }),
      onKeyDown: chainHandlers(props.onKeyDown, (event) => {
        if (isLocked(event.currentTarget)) return;
        const { activeId } = latestState.current;
        const isTaken = send({ type: "press", press: event.nativeEvent });
        if (isTaken) event.preventDefault();
        if (latestState.current.activeId !== activeId) {
          scrollRoot.current = getRoot(event.currentTarget);
        }
      }),
    }),
    getListProps: (props) => ({
      ...props,
      ...(isHydrated && attributes.list),
      // A press in the list keeps focus in the text field.
      onMouseDown: chainHandlers(props.onMouseDown, (event) => {
        event.preventDefault();
      }),
      onMouseMove: chainHandlers(props.onMouseMove, (event) => {
        send({ type: "point", id: findEventOption(event)?.id ?? null });
      }),
      onMouseLeave: chainHandlers(props.onMouseLeave, () => {
        send({ type: "point", id: null });
      }),
      onClick: chainHandlers(props.onClick, (event) => {
        const option = findEventOption(event);
        const field = getRoot(
          event.currentTarget,
        ).querySelector<HTMLInputElement>(`[aria-controls="${listId}"]`);
        if (option === undefined || (field !== null && isLocked(field))) return;
        send({ type: "choose", id: option.id });
      }),
    }),
    getOptionProps: (option) =>
      isHydrated ? attributes.readOption(option) : {},
  };
}
