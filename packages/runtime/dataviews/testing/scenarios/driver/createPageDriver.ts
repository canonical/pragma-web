import { assertInvariant } from "../../../src/lib/assertion/index.js";
import type { ScenarioDriver } from "../types.js";
import createAnnouncementReader from "./createAnnouncementReader.js";
import createFieldEditor from "./createFieldEditor.js";
import findByRole from "./findByRole.js";
import findFocused from "./findFocused.js";
import findParent from "./findParent.js";
import pressElement from "./pressElement.js";
import pressKeyOn from "./pressKeyOn.js";
import readShownText from "./readShownText.js";
import readStates from "./readStates.js";
import typeInto from "./typeInto.js";
import type { DrivenPage, ListedControl, NamedControl } from "./types.js";

/** How many times a page is let draw before it is taken for settled. */
const SETTLE_ROUNDS = 3;

/** The roles whose name says where a control inside them is. */
const PLACES = ["group", "listitem", "list", "dialog", "table"];

/** The roles a control with the focus may have without saying so. */
const FOCUSABLE_ROLES = [
  "button",
  "combobox",
  "link",
  "checkbox",
  "radio",
  "textbox",
  "searchbox",
  "spinbutton",
  "menuitem",
  "separator",
  "group",
  "region",
  "table",
  "summary",
];

/** Whether an element is inside another, through any shadow root. */
const isInside = (element: Element | null, outer: Element): boolean =>
  element !== null &&
  (element === outer || isInside(findParent(element), outer));

/**
 * Create the driver a scenario reaches a page through: it finds a control by
 * its role and name, in the page and in every shadow root of it, and does
 * with it what a reader's mouse and keys do. It knows no framework: how the
 * page draws, and how its time goes by, is the page's to say.
 *
 * It reads no layout but whether an element is drawn, and none of a package's
 * stylesheets, and a modal does not take the page behind it out of reach:
 * those are a browser test's.
 *
 * @note Impure: drives the page and moves the focus.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createPageDriver({
  container,
  flush,
  advance,
  hydrate,
  resize,
  dispose,
}: DrivenPage): ScenarioDriver {
  const elsewhere = document.createElement("button");
  elsewhere.textContent = "Elsewhere";
  document.body.append(elsewhere);
  const elements = new WeakMap<NamedControl, HTMLElement>();
  const announced: string[] = [];
  const editor = createFieldEditor(flush);
  const readAnnounced = createAnnouncementReader(container);

  const list = (role: string): readonly ListedControl[] =>
    findByRole(container, role).map(({ element, name, description }) => {
      const control = {
        role,
        name,
        ...(description === "" ? {} : { description }),
        ...readStates(element),
        /** The names of the places around it, read where a scenario asks. */
        get in(): readonly string[] {
          return PLACES.flatMap((place) => findByRole(container, place))
            .concat(
              findByRole(container, "summary").map((summary) => ({
                ...summary,
                element: assertInvariant(
                  summary.element.parentElement,
                  "a summary is in its disclosure",
                ),
              })),
            )
            .filter((place) => isInside(element, place.element))
            .map((place) => place.name);
        },
      };
      elements.set(control, element);
      return control;
    });

  /** The element a scenario names: the one it was listed as, or by name. */
  const reach = (wanted: NamedControl): HTMLElement => {
    const { role, name } = wanted;
    const element =
      elements.get(wanted) ??
      findByRole(container, role).find(
        (one) => name === null || one.name === name,
      )?.element;
    if (element === undefined) throw new Error(`no ${role} "${name}"`);
    return element;
  };

  return {
    list,
    readFocus: () => {
      const focused = findFocused();
      if (!isInside(focused, container)) return null;
      const said = focused.getAttribute("role");
      const found = (said === null ? FOCUSABLE_ROLES : [said])
        .flatMap(list)
        .find((control) => elements.get(control) === focused);
      if (found === undefined) {
        throw new Error(`the focus is on no control: ${focused.outerHTML}`);
      }
      return found;
    },
    readText: () => readShownText(container),
    readAnnouncements: () => [...announced],
    type: (on, text) => typeInto(reach(on), text, editor, flush),
    press: (on) => pressElement(reach(on), flush),
    pressKey: (on, key) => {
      if (on !== null) flush(() => reach(on).focus());
      pressKeyOn(key, editor, flush);
    },
    focus: (on) => flush(() => reach(on).focus()),
    leave: () => flush(() => elsewhere.focus()),
    resize,
    hydrate,
    settle: async () => {
      // In rounds: what one draws may ask for another frame.
      for (let round = 0; round < SETTLE_ROUNDS; round += 1) {
        await advance();
      }
      announced.push(...readAnnounced());
    },
    dispose: () => {
      dispose();
      elsewhere.remove();
    },
  };
}
