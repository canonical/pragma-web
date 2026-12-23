/**
 * What a combobox needs to know of an option. An application's own options
 * carry more.
 *
 * @experimental Names may change until the first components adopt this surface.
 */
export type ListOption = {
  /** Unique within the list, across its groups. */
  readonly id: string;
  /** The option can be neither pointed at nor chosen. */
  readonly disabled?: boolean | undefined;
  /**
   * The option does something to the list, such as folding a group, and is no
   * value of its own. Choosing it leaves the list open on it. A move that
   * enters the list goes to it only where no other option is enabled.
   */
  readonly isAction?: boolean | undefined;
};

/**
 * What a combobox's list is made of, beside its state.
 *
 * @experimental Names may change until the first components adopt this surface.
 */
export type ComboboxList = {
  /** The options as drawn, in order, those of every group in one array. */
  readonly options: readonly ListOption[];
  /**
   * The ids of the options that read as selected. It changes nothing else.
   * Without it, the active option of a single choice reads as selected unless
   * it is an action, and no option of several does.
   */
  readonly selected?: ReadonlySet<string> | undefined;
  /** Several options can be selected, so choosing one keeps the list open. */
  readonly isMultiple?: boolean | undefined;
};

/**
 * Whether a combobox's list is open, and the option it points at.
 *
 * @experimental Names may change until the first components adopt this surface.
 */
export type ComboboxState = {
  readonly isOpen: boolean;
  /** The option that Enter would choose, by id, or null for none. */
  readonly activeId: string | null;
};

/**
 * What can happen to a combobox.
 *
 * - `press`: a key went down in the text field. `press` takes the platform's
 *   own keyboard event.
 * - `edit`: the text changed.
 * - `point`: the pointer is over an option, or over none.
 * - `choose`: an option was clicked.
 * - `open` and `close`: the caller asks for it.
 *
 * @experimental Names may change until the first components adopt this surface.
 */
export type ComboboxEvent =
  | {
      readonly type: "press";
      readonly press: {
        readonly key: string;
        readonly keyCode: number;
        readonly shiftKey: boolean;
        readonly altKey: boolean;
        readonly ctrlKey: boolean;
        readonly metaKey: boolean;
        readonly isComposing: boolean;
      };
    }
  | { readonly type: "edit" }
  | { readonly type: "point"; readonly id: string | null }
  | { readonly type: "choose"; readonly id: string }
  | { readonly type: "open" }
  | { readonly type: "close" };

/**
 * What an event leads to.
 *
 * @experimental Names may change until the first components adopt this surface.
 */
export type ComboboxStep = {
  /** The next state: the same object when the event changed nothing. */
  readonly state: ComboboxState;
  /** The option chosen, for the caller to act on, or null for none. */
  readonly chosenId: string | null;
  /** The combobox used the key pressed, so the browser must not. */
  readonly isTaken: boolean;
};

/**
 * The attributes of a combobox's elements, named as in HTML.
 *
 * @experimental Names may change until the first components adopt this surface.
 */
export type ComboboxAttributes = {
  /** For the text field. */
  readonly input: {
    readonly role: "combobox";
    readonly "aria-autocomplete": "list";
    readonly "aria-expanded": boolean;
    readonly "aria-controls": string | undefined;
    readonly "aria-activedescendant": string | undefined;
  };
  /** For the element that holds the options. It needs a label besides. */
  readonly list: {
    readonly id: string;
    readonly role: "listbox";
    readonly "aria-multiselectable": true | undefined;
  };
  /** Read the attributes for one option's element. */
  readonly readOption: (option: ListOption) => {
    readonly id: string;
    readonly role: "option";
    readonly "aria-selected": boolean;
    readonly "aria-disabled": true | undefined;
  };
};
