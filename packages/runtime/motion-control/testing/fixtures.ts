import type { Frames, ProfileOptions, Scene, Stuck } from "../src/lib/index.js";

/** Three small frames: a list with a heading and a line; a later frame with an empty line; a frame with no line. */
export const FRAMES: Frames = {
  a: {
    id: "a",
    code: "A1",
    view: "list",
    state: "rest",
    later: false,
    device: "phone",
    html: '<header class="top">Top</header><main class="list"><h3 class="head">Group</h3><p class="row">One</p><p class="row focus">Two</p></main><input class="line" value="Hello you">',
  },
  b: {
    id: "b",
    code: "",
    view: "list",
    state: "",
    later: true,
    device: "phone",
    html: '<main class="list"><p class="row">Three</p></main><input class="line" value="">',
  },
  plain: {
    id: "plain",
    code: "",
    view: "page",
    state: "",
    later: false,
    device: "phone",
    html: "<p>Nothing to type in.</p>",
  },
};

/** A profile for those frames: the list rolls, its heading stays, a slide carries the row. */
export const PROFILE: ProfileOptions = {
  scroll: { touch: ".list", wheel: ".list" },
  stick: (rolling): Stuck | undefined => {
    const head = rolling.querySelector<HTMLElement>(".head");
    return head === null ? undefined : { box: rolling, head };
  },
  slideTarget: (target) => target.closest<HTMLElement>(".row") ?? target,
};

/** Every interaction by touch and by key, a typed frame, a wait, and a frame that does not exist. */
export const TOUCH_SCENE: Scene = {
  id: "touch",
  title: "By touch",
  clip: true,
  about: { kind: "journey", name: "first list" },
  steps: [
    { frame: "a", hold: 1000, say: "At rest." },
    { do: "tap", on: ".row.focus", chapter: "Touch", say: "A tap." },
    { do: "hold", on: ".row" },
    { do: "slide", on: ".row.focus" },
    { do: "slide", on: ".row.focus", to: "end", depth: "deep" },
    { do: "drag" },
    { do: "drag", dy: 50 },
    { frame: "a", type: true, hold: 600, chapter: "Keys" },
    { do: "key", k: "Enter" },
    { do: "type", text: "abc" },
    { do: "type" },
    { do: "wait" },
    { frame: "nope", hold: 500 },
    { frame: "b", hold: 500, say: "Later." },
  ],
};

/** Every interaction with a mouse, on a wide screen. */
export const MOUSE_SCENE: Scene = {
  id: "mouse",
  title: "With a mouse",
  device: "wide",
  loop: false,
  steps: [
    { frame: "a", hold: 1000 },
    { do: "wheel" },
    { do: "move", on: ".row" },
    { do: "click", on: ".line" },
    { do: "wheel" },
    { do: "wheel", on: ".list", dy: 60 },
    { frame: "b", hold: 500 },
    { do: "key", k: "/" },
  ],
};
