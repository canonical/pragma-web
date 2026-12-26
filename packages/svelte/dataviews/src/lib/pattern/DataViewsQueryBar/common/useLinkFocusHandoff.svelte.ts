import { untrack } from "svelte";
import { readFocused } from "../../../focus/index.js";

/** What held focus as scripts took over. */
type Handed = {
  /** The bar the control stood in. */
  readonly bar: Element;
  readonly name: string | null;
  readonly chipId: string | null;
  /** Whether it stood in the filters' disclosure, which goes once they run. */
  readonly isInDisclosure: boolean;
  /** The quick filter panel focus was in, by its id, or null. */
  readonly panelId: string | null;
};

/** What a control is called: its label, or else its text. */
const readName = (control: Element): string | null =>
  control.getAttribute("aria-label") ?? control.textContent;

/**
 * The chip or quick filter a control belongs to, by its id, or null outside
 * both: two refused chips on one field have clear controls of one name, as
 * two quick filters have "All".
 */
const readChipId = (control: Element): string | null =>
  control.closest(".ds.query-chip, .ds.filter-options")?.id ?? null;

/**
 * Hand focus from a link drawn before scripts to the button that takes its
 * place once they run: a reader who tabbed to a Remove or Clear link stays on
 * its control, and one on a quick filter panel's submit button, which goes,
 * stays in the panel. The bar's links carry no id of the machine's, so they
 * are matched by name and chip within the bar. Focus in the filters'
 * disclosure, which goes once scripts run, goes to its match where that shows,
 * or else to the entry.
 *
 * @param getRoot - Reads the bar's outer element.
 * @param getScripted - Reads whether scripts have taken over.
 * @note Impure: reads and moves focus.
 */
export default function useLinkFocusHandoff(
  getRoot: () => HTMLElement | undefined,
  getScripted: () => boolean,
): void {
  let handed = $state.raw<Handed | null>(null);
  // Notes what of a bar holds the focus, once, as the bar starts and before
  // it draws: over a server's page the bar is drawn already, and the first
  // machine observed takes its links away, and the focus with them. Its own
  // element is not known yet, so the bar around the focus is noted with it.
  $effect.pre(() => {
    untrack(() => {
      if (getScripted()) return;
      const active = readFocused(document);
      const bar = active?.closest(".ds.data-views-query-bar");
      if (active == null || bar == null) return;
      const isInDisclosure =
        active.closest(".ds.data-views-query-bar-filters-disclosure") !== null;
      // Only a quick filter panel's submit button goes; its other controls
      // stay.
      const panel = active.matches(
        '.ds.filter-button-panel .ds.data-views-quick-filter-form > [type="submit"]',
      )
        ? active.closest(".ds.filter-button-panel")
        : null;
      const panelId = panel === null ? null : panel.id;
      if (
        !(active instanceof HTMLAnchorElement) &&
        !isInDisclosure &&
        panelId === null
      ) {
        return;
      }
      handed = {
        bar,
        name: readName(active),
        chipId: readChipId(active),
        isInDisclosure,
        panelId,
      };
    });
  });
  // Puts the focus on what took the noted control's place, once scripts have
  // taken over and the drawing that brought the buttons is done.
  $effect(() => {
    if (handed === null || !getScripted()) return;
    const held = handed;
    untrack(() => {
      handed = null;
      const root = getRoot();
      // Another bar's focus is that bar's to hand on.
      if (root === undefined || root !== held.bar) return;
      for (const button of root.querySelectorAll("button")) {
        if (
          readName(button) === held.name &&
          readChipId(button) === held.chipId
        ) {
          button.focus();
          // One of that name that does not show takes no focus: in a closed
          // panel, or the narrow bar's in a wide one.
          if (readFocused(document) === button) return;
        }
      }
      // A control of the disclosure with no match that shows hands focus to the
      // entry.
      if (held.isInDisclosure) {
        root.querySelector<HTMLElement>('[data-control="entry"]')?.focus();
        return;
      }
      // A panel's submit button hands focus to the panel's first control, or
      // to the panel itself.
      if (held.panelId !== null) {
        const tree = root.getRootNode() as Document | ShadowRoot;
        const panel = tree.getElementById(held.panelId);
        (
          panel?.querySelector<HTMLElement>(
            'input:not([type="hidden"]):not([disabled]):not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"])',
          ) ?? panel
        )?.focus();
      }
    });
  });
}
