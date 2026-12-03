import type { KeyCap, Sprite } from "../moment/index.js";
import { ARC_SVG, KEYS_SHOWN, OUTLINE_GAP, POINTER_SVG } from "./constants.js";
import formatKey from "./formatKey.js";
import makeElement from "./makeElement.js";
import readLayerBox from "./readLayerBox.js";
import type { KeysMode } from "./types.js";

const place = (mark: HTMLElement, x: number, y: number): HTMLElement => {
  mark.style.left = `${x}px`;
  mark.style.top = `${y}px`;
  return mark;
};

/** One keycap: the key's name, as strong as it is shown, a little lower while it is pressed. */
const drawCap = (cap: KeyCap): HTMLElement => {
  const key = makeElement("div", `mo-key${cap.down ? " down" : ""}`);
  key.textContent = cap.label;
  key.style.opacity = String(cap.opacity);
  key.style.transform = `translateY(${cap.down ? 2 : 0}px)`;
  return key;
};

/** A symbol drawn where it happens: everything but keys, which are drawn last, by how keys are shown. */
type Mark = Exclude<Sprite, { kind: "key" } | { kind: "keys" }>;

const isMark = (sprite: Sprite): sprite is Mark =>
  sprite.kind !== "key" && sprite.kind !== "keys";

const drawSprite = (sprite: Mark): HTMLElement => {
  if (sprite.kind === "touch") {
    const finger = place(
      makeElement(
        "div",
        `mo-touch${sprite.down ? " down" : ""}`,
        sprite.arc === undefined ? "" : ARC_SVG,
      ),
      sprite.x,
      sprite.y,
    );
    if (sprite.opacity !== undefined) {
      finger.style.opacity = String(sprite.opacity);
    }
    if (sprite.scale !== undefined) {
      finger.style.transform = `translate(-50%,-50%) scale(${sprite.scale})`;
    }
    finger
      .querySelector("circle")
      ?.setAttribute("stroke-dasharray", `${sprite.arc} 100`);
    return finger;
  }
  if (sprite.kind === "ring") {
    const ring = place(
      makeElement("div", `mo-ring${sprite.small ? " sm" : ""}`),
      sprite.x,
      sprite.y,
    );
    ring.style.opacity = String(sprite.opacity);
    ring.style.transform = `translate(-50%,-50%) scale(${sprite.scale})`;
    return ring;
  }
  if (sprite.kind === "tail") {
    const trail = place(
      makeElement(
        "div",
        `mo-tail${sprite.vertical ? " v" : ""}${sprite.reverse ? " rev" : ""}`,
      ),
      sprite.x,
      sprite.y,
    );
    trail.style[sprite.vertical ? "height" : "width"] = `${sprite.length}px`;
    return trail;
  }
  if (sprite.kind === "pointer") {
    return place(makeElement("div", "mo-ptr", POINTER_SVG), sprite.x, sprite.y);
  }
  const wheel = place(
    makeElement("div", "mo-wheel", "<i></i>"),
    sprite.x,
    sprite.y,
  );
  (wheel.firstElementChild as HTMLElement).style.transform =
    `translateY(${sprite.turn}px)`;
  return wheel;
};

/** What `drawSprites` may be told about the keys of the moment. */
interface KeysDrawn {
  /** Whether words are arriving in the frame's line. */
  typing: boolean;
  /** What was typed and pressed on the frame so far: letters as they are, keys by their sign. */
  strokes: string;
  /** How keys are shown: a sign, when left out, or the letters themselves. */
  keys?: KeysMode;
  /**
   * The frame's line, to stand the keys shown as letters just over it: a strip on the line would hide the words
   * it is about. With no line, the strip stands at the foot of the screen.
   */
  line?: HTMLElement | null;
  /** What to outline, each with a box drawn round it, in the colour of the interactions. */
  outlined: HTMLElement[];
}

/**
 * Draws the symbols of one moment into the layer over a screen, in place of whatever the layer held.
 *
 * Keys come last. As a sign, typing is a small mark that words are arriving, and a named key a keycap in a
 * corner. As letters, both are one strip of keystrokes, the way a recording of a screen shows them: the mark,
 * then what was typed and pressed on the frame, keys by their sign so a typo taken back reads `bikr⌫e`, the
 * newest marked; a key being pressed stands at the end as a cap with its name. The strip stands just over the
 * frame's line, so the words being typed stay in view; how far over is the stylesheet's `--mo-keys-gap`.
 *
 * @param layer - The element laid over the screen.
 * @param sprites - The symbols, in the order they are drawn.
 * @param drawn - Whether words are arriving, what was typed and pressed, how keys are shown, and what to outline.
 * @note Impure: it replaces the layer's children.
 */
export default function drawSprites(
  layer: HTMLElement,
  sprites: Sprite[],
  drawn: KeysDrawn = { typing: false, strokes: "", outlined: [] },
): void {
  const letters = drawn.keys === "letters";
  const pressed = letters
    ? sprites.find((sprite) => sprite.kind === "key")
    : undefined;
  const run = sprites.find((sprite) => sprite.kind === "keys");
  layer.replaceChildren(...sprites.filter(isMark).map(drawSprite));
  // A box round what is outlined, measured from the layer, so nothing the frame styles can hide it.
  const around = readLayerBox(layer);
  for (const element of drawn.outlined) {
    const box = element.getBoundingClientRect();
    const outline = makeElement("div", "mo-outline");
    outline.style.left = `${(box.left - around.left) / around.scale - OUTLINE_GAP}px`;
    outline.style.top = `${(box.top - around.top) / around.scale - OUTLINE_GAP}px`;
    outline.style.width = `${box.width / around.scale + OUTLINE_GAP * 2}px`;
    outline.style.height = `${box.height / around.scale + OUTLINE_GAP * 2}px`;
    layer.appendChild(outline);
  }
  if (!letters) {
    // The run of keys, in one row from the corner: the newest stays in the corner, earlier ones beside it.
    if (run === undefined && !drawn.typing) return;
    const row = makeElement("div", "mo-key-run");
    row.append(...(run?.caps ?? []).map(drawCap));
    if (drawn.typing) {
      row.appendChild(makeElement("div", "mo-key mo-typing", "abc"));
    }
    layer.appendChild(row);
    return;
  }
  if (!drawn.typing && pressed === undefined) return;
  const shown = drawn.strokes.slice(-KEYS_SHOWN);
  const strip = makeElement(
    "div",
    "mo-keys",
    '<span class="mo-keys-sign">abc</span><span class="mo-keys-past"></span><b></b>',
  );
  // A key being pressed is the newest keystroke; otherwise the last letter typed is.
  (strip.children[1] as HTMLElement).textContent = pressed
    ? shown
    : shown.slice(0, -1);
  (strip.children[2] as HTMLElement).textContent = pressed
    ? ""
    : shown.slice(-1);
  if (pressed?.kind === "key") {
    const cap = makeElement("kbd", `mo-keys-cap${pressed.down ? " down" : ""}`);
    cap.textContent = formatKey(pressed.label);
    strip.appendChild(cap);
    strip.style.opacity = String(pressed.opacity);
  }
  if (drawn.line) {
    const over =
      (around.top +
        around.height * around.scale -
        drawn.line.getBoundingClientRect().top) /
      around.scale;
    strip.style.setProperty("--mo-keys-over", `${over}px`);
  }
  layer.appendChild(strip);
}
