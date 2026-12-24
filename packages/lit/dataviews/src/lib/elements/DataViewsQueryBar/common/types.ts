import type { TemplateResult } from "lit";

/** The mark a part of a clause, a filter's name or a word shows. */
export type Condition =
  "inclusion" | "exclusion" | "match" | "range" | "presence";

/**
 * What makes an entry the combobox of the suggestions: how the one that
 * holds the tab stop controls the list while it shows.
 */
export type EntryCombobox = {
  /** Whether the list shows under this entry. */
  readonly expanded: boolean;
  /** The list's id, while it shows under this entry. */
  readonly controls: string | undefined;
  /** The id of the option highlighted, while one is. */
  readonly activeDescendant: string | undefined;
  /** The id of the list's footer, which describes the entry. */
  readonly describedBy: string | undefined;
  /** The name the list is tethered by, while it shows under this entry. */
  readonly anchorName: string | undefined;
  /** A press in the text, which highlights nothing. */
  readonly onClick: () => void;
};

/** One settled part of a chip: a piece of text, which may be activated. */
export type ChipSegment = {
  readonly kind: "segment";
  /** Its own among the chip's parts. */
  readonly key: string;
  readonly text: string;
  /** What it is called, where that differs from its text. */
  readonly label?: string | undefined;
  readonly condition?: Condition | undefined;
  readonly invalid?: boolean | undefined;
  /** Why the chip was refused, or what is wrong with the part. */
  readonly description?: string | undefined;
  /** The id the focus functions find it by, in a toolbar. */
  readonly control?: string | undefined;
  /** What the part is, where its host marks it. */
  readonly part?: string | undefined;
  readonly onActivate?: (() => void) | undefined;
};

/** The part of a chip being typed. */
export type ChipEntry = {
  readonly kind: "entry";
  readonly key: string;
  /** The id the focus functions find it by. */
  readonly control: string;
  readonly label: string;
  readonly value: string;
  readonly placeholder?: string | undefined;
  /** A pattern shown behind the text, such as "YYYY-MM-DD". */
  readonly template?: string | undefined;
  /** The format in words, which describes the input. */
  readonly formatDescription?: string | undefined;
  readonly suffix?: string | undefined;
  readonly invalid?: boolean | undefined;
  /** What is wrong with what is typed. */
  readonly description?: string | undefined;
  readonly combobox?: EntryCombobox | undefined;
  readonly onInput: (text: string) => void;
};

/** One chip: a clause as parts read together and changed one at a time. */
export type QueryChipProps = {
  /** Its own in its shadow root; a chip in a toolbar has one. */
  readonly id?: string | undefined;
  /** The whole clause in words, which names an interactive chip's group. */
  readonly label?: string | undefined;
  /** Its tone; "error" is a refused clause's. */
  readonly severity?: "information" | "warning" | "error" | undefined;
  /** Whether its parts read as one piece or as several. */
  readonly unity?: "separated" | "joined" | undefined;
  readonly disabled?: boolean | undefined;
  readonly parts: readonly (ChipSegment | ChipEntry)[];
  /** The control that removes it: a link where it leads somewhere. */
  readonly remove?:
    | {
        readonly label: string;
        readonly href?: string | undefined;
        readonly control?: string | undefined;
        readonly onRemove?: (() => void) | undefined;
      }
    | undefined;
  /** The id the focus functions find the chip itself by. */
  readonly control?: string | undefined;
  /**
   * The id of the control that holds the toolbar's one tab stop; undefined
   * for a chip in no toolbar, whose controls are tab stops of their own.
   */
  readonly tabStop?: string | undefined;
  /** What the ids inside it start with. */
  readonly prefix: string;
  /** Whether scripts run it: before, no part takes focus or text. */
  readonly scripted: boolean;
};

/** One suggestion under an entry. */
export type SuggestedOption = {
  readonly id: string;
  readonly label: string;
  /** What it is called, where that differs from its label. */
  readonly name?: string | undefined;
  readonly hint?: string | null | undefined;
  /** The clause holds it already. */
  readonly current?: boolean | undefined;
  readonly disabled?: boolean | undefined;
  /** Options of one group stand together, under a line. */
  readonly group?: string | undefined;
};

/** What the suggestions show, and what pointing at one and choosing it do. */
export type SuggestionsProps = {
  readonly isOpen: boolean;
  readonly prefix: string;
  readonly label: string;
  readonly options: readonly SuggestedOption[];
  readonly highlighted?: string | undefined;
  readonly loading?: boolean | undefined;
  readonly emptyText?: string | undefined;
  readonly footer?: string | undefined;
  readonly onSelect?: ((id: string) => void) | undefined;
  readonly onHighlight?: ((id: string | undefined) => void) | undefined;
};

/** The field of the query: its chips, its entry, and its suggestions. */
export type QueryInputProps = Omit<SuggestionsProps, "isOpen" | "prefix"> & {
  readonly description?: string | undefined;
  /** The chips' group, drawn by `renderQueryChips`, or nothing. */
  readonly chips?: TemplateResult | undefined;
  readonly value: string;
  readonly placeholder?: string | undefined;
  /** What a GET form submits the entry as; without one it waits for scripts. */
  readonly name?: string | undefined;
  readonly open?: boolean | undefined;
  readonly loadingLabel?: string | undefined;
  readonly disabled?: boolean | undefined;
  /** The control that clears the field: a link where it leads somewhere. */
  readonly clear?:
    | {
        readonly label: string;
        readonly href?: string | undefined;
        readonly onClear?: (() => void) | undefined;
      }
    | undefined;
  /** The id of the control that holds the toolbar's one tab stop. */
  readonly tabStop?: string | undefined;
  /** How many chips the field's one line hides, and the words for them. */
  readonly hiddenCount?: number | undefined;
  readonly hiddenLabel?: ((count: number) => string) | undefined;
  /** What the ids inside it start with. */
  readonly prefix?: string | undefined;
  readonly scripted: boolean;
  readonly onInput: (text: string) => void;
};
