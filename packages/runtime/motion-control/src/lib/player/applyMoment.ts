import type { Moment } from "../moment/index.js";
import {
  FOCUSABLE,
  OUTLINE_MARK,
  STATE_MARKS,
  TYPED_INTO,
  VISITABLE,
} from "./constants.js";
import formatKeySign from "./formatKeySign.js";
import type { Applied, Outline, Profile } from "./types.js";

/**
 * Makes a frame show one moment: the words typed so far, what a step carries or rolls, and the marks for what
 * is hovered, pressed, focused and visited.
 *
 * Every change is one the returned function takes back, so a frame that is not drawn afresh for each moment, a
 * part of a living page for instance, can be brought back to how it was before the next moment is applied.
 *
 * @param screen - The element that holds the frame.
 * @param moment - The moment to show.
 * @param profile - What the page says about its frames: where words go, what a slide carries, what stays in
 * place on a scroll.
 * @param outline - What to outline while a step acts on it: what keys go to, unless `keys` is false, and what
 * a click or a tap presses, when `click` is true.
 * @returns Whether words are still arriving in the frame's line, what was typed and pressed on the frame so
 * far, the line, and a function that takes every change back.
 * @note Impure: it changes the frame's elements.
 */
export default function applyMoment(
  screen: HTMLElement,
  moment: Moment,
  profile: Profile,
  outline: Outline = {},
): Applied {
  const taken: (() => void)[] = [];
  const within = (selector: string | undefined): HTMLElement | null =>
    selector ? screen.querySelector<HTMLElement>(selector) : null;
  const style = (element: HTMLElement, name: string, value: string): void => {
    const before = element.style.getPropertyValue(name);
    element.style.setProperty(name, value);
    taken.push(() => element.style.setProperty(name, before));
  };
  const mark = (element: Element, name: string): void => {
    if (element.hasAttribute(name)) return;
    element.setAttribute(name, "");
    taken.push(() => element.removeAttribute(name));
  };
  const markUp = (from: HTMLElement | null, name: string): void => {
    for (
      let element = from;
      element !== null && element !== screen;
      element = element.parentElement
    ) {
      mark(element, name);
    }
  };

  // Typing happens in the frame's own line. A step with words of its own types them at the end of what the line
  // holds; a step with none types the frame's own words into an empty line. A key that takes a letter back
  // takes it from the end. Everything typed and pressed on the frame so far is kept as its keystrokes.
  const line = screen.querySelector<HTMLElement>(profile.line);
  let typing = false;
  let strokes = "";
  if (line !== null) {
    const own = profile.readLine(line);
    for (const typed of moment.typing) {
      const before = profile.readLine(line);
      typing = typed.shown < 1;
      if (typed.key !== undefined) strokes += formatKeySign(typed.key);
      if (typed.erase === undefined && typed.key !== undefined) continue;
      let after: string;
      if (typed.erase === undefined) {
        const words = typed.text ?? own;
        const letters = words.slice(0, Math.round(words.length * typed.shown));
        strokes += letters;
        after = typed.text === undefined ? letters : before + letters;
      } else {
        after = before.slice(0, Math.max(0, before.length - typed.erase));
      }
      profile.writeLine(line, after);
      taken.push(() => profile.writeLine(line, before));
    }
  }

  for (const effect of moment.effects) {
    if (effect.kind === "carry") {
      const carried = profile.slideTarget(within(effect.aim.on) ?? screen);
      style(carried, "transform", `translateX(${effect.dx}px)`);
      if (effect.opacity !== undefined) {
        style(carried, "opacity", String(effect.opacity));
      }
      continue;
    }
    // Content rolls; what the design keeps in place stays, from the first pixel.
    const moved = `translateY(${effect.dy}px)`;
    for (const rolling of screen.querySelectorAll<HTMLElement>(
      effect.selector,
    )) {
      const stuck = effect.dy < 0 ? profile.stick(rolling) : undefined;
      if (stuck === undefined) {
        style(rolling, "transform", moved);
        continue;
      }
      // The head keeps its place; the rest passes under it and is cut off at the top edge of the box.
      stuck.head.classList.add("mo-stuck");
      taken.push(() => stuck.head.classList.remove("mo-stuck"));
      style(stuck.box, "clip-path", "inset(0 -40px)");
      for (const child of stuck.box.children) {
        if (child !== stuck.head)
          style(child as HTMLElement, "transform", moved);
      }
    }
    if (effect.dy !== 0) {
      const back = profile.onScroll(screen);
      if (back) taken.push(back);
    }
  }

  // A clip has no real pointer and no real focus, so the page's own rules for them never apply. A mark is set
  // for each state instead, on the element and, where a browser would, on what holds it.
  const { states } = moment;
  markUp(within(states.hover), STATE_MARKS.hover);
  markUp(within(states.active), STATE_MARKS.active);
  for (const pressed of states.visited) {
    const link = within(pressed)?.closest(VISITABLE);
    if (link) mark(link, STATE_MARKS.visited);
  }
  let holder: HTMLElement | null = null;
  if (states.focus !== undefined) {
    const typed = "line" in states.focus;
    const target = within(
      "on" in states.focus ? states.focus.on : profile.line,
    );
    // Focus goes to what can hold it: the target, what holds the target, or the field inside a line. What
    // holds it has to be part of the frame, not the screen it is drawn in or anything round it.
    const held =
      target?.closest<HTMLElement>(FOCUSABLE) ??
      (typed
        ? (target?.querySelector<HTMLElement>(FOCUSABLE) ?? target)
        : null);
    if (held && !held.contains(screen)) {
      holder = held;
      mark(holder, STATE_MARKS.focus);
      if (typed || holder.matches(TYPED_INTO)) {
        mark(holder, STATE_MARKS["focus-visible"]);
      }
      markUp(holder, STATE_MARKS["focus-within"]);
    }
  }

  // Outlined in the colour of the interactions while a step acts on it: what typed words and pressed keys go
  // to, the element in focus or else the line; and, where the page asks, what a click or a tap pressed.
  const keyed =
    typing || moment.sprites.some((sprite) => sprite.kind === "key");
  // The outline is drawn over the frame, where the page's own styles cannot take it away; the mark stays on the
  // element for a page that wants to style it as well.
  const outlined: HTMLElement[] = [];
  const keysGoTo = holder ?? line;
  if (outline.keys !== false && keyed && keysGoTo) outlined.push(keysGoTo);
  const pressed = within(moment.pressed);
  if (outline.click === true && pressed) outlined.push(pressed);
  for (const element of outlined) mark(element, OUTLINE_MARK);

  return {
    typing,
    strokes,
    line,
    outlined,
    undo: () => {
      for (const back of taken.reverse()) back();
      taken.length = 0;
    },
  };
}
