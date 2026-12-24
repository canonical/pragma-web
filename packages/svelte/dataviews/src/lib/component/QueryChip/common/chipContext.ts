import { createContext } from "svelte";

/** One part of a chip, as the chip reads it: every member a getter. */
export type ChipPart = {
  readonly kind: "segment" | "entry";
  /** The id the part gives its description. */
  readonly descriptionId: string;
  /** Whether the part is at fault. */
  readonly invalid: boolean;
  /** Why it is at fault, or what describes it. */
  readonly description: string | undefined;
  /** Whether the part takes focus once scripts run. */
  readonly interactive: boolean;
  /** The part's element, once it is drawn: where it stands among the parts. */
  readonly element: Element | null | undefined;
};

/** What a chip shares with each of its parts. */
export type ChipContext = {
  /** The chip's id, which prefixes its entry's. */
  readonly id: string | undefined;
  /** Whether scripts have taken over. */
  readonly scripted: boolean;
  readonly disabled: boolean;
  /** Whether the chip's clause was refused. */
  readonly refused: boolean;
  /** The first segment, which shows a refused chip's glyph and takes focus first. */
  readonly first: ChipPart | undefined;
  /** The description ids of the parts at fault other than the first segment. */
  readonly faultIds: readonly string[];
  /**
   * Add a part, as it initialises, which may be between two others.
   *
   * @returns What takes the part away again.
   * @throws Where the chip's composition does not hold.
   */
  readonly register: (part: ChipPart) => () => void;
};

/**
 * The chip around a segment or an entry, as `[get, set, has]`: set by a chip
 * while it initialises, and read by its parts while they do.
 */
const chipContext = createContext<ChipContext>();

export default chipContext;
