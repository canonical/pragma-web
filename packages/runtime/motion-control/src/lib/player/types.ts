import type { Scene } from "../cast/index.js";

/** One frame of the page: a drawn state of a screen, with what the page says about it. */
export interface Frame {
  /** The frame's name. */
  id: string;
  /** A short spoken name, such as a letter and a number. */
  code: string;
  /** The view the frame belongs to. */
  view: string;
  /** The state it shows. */
  state: string;
  /** Whether it is flagged as not part of the first version. */
  later: boolean;
  /** The name of the shell it is drawn in. */
  device: string;
  /** Its HTML. */
  html: string;
}

/** The frames by every name they answer to: their id, and their code when they have one. */
export type Frames = Record<string, Frame>;

/** What a page may say about a frame beyond its own attributes. */
export type FrameMeta = Partial<Omit<Frame, "id" | "html" | "later">> & {
  id: string;
};

/** A box that rolls with one part of it staying in place. */
export interface Stuck {
  /** The element whose children roll. */
  box: HTMLElement;
  /** The child that stays. */
  head: HTMLElement;
}

/** Where a figure's title stands: in a bar above the screen, or in the panel below it. */
export type TitlePlace = "above" | "below";

/**
 * What a figure shows beside its screen. Each section shows whole when left out, is hidden whole when false, and
 * can be given as its parts, each of which shows unless it is false.
 */
export interface Shown {
  /**
   * The title's row: what the scene is (`kind`: Scene or Clip), its title, what it is about (`about`), and the
   * three dots of the menu (`menu`). The title itself shows whenever the row does.
   */
  title?: boolean | { kind?: boolean; about?: boolean; menu?: boolean };
  /**
   * The caption's rows: the code of the frame in view (`code`), its name (`frame`), the interaction while it
   * happens (`interaction`), the count of steps or the chapter (`count`), and the caption's words (`words`).
   */
  caption?:
    | boolean
    | {
        code?: boolean;
        frame?: boolean;
        interaction?: boolean;
        count?: boolean;
        words?: boolean;
      };
  /**
   * The controls' row: back, play and forward (`steps`), the bar to scrub (`bar`), the speed (`speed`) and the
   * time (`time`).
   */
  timeline?:
    | boolean
    | { steps?: boolean; bar?: boolean; speed?: boolean; time?: boolean };
}

/** The three readings of the time under a clip: how far in, how long in all, how much is left. */
export type TimeMode = "elapsed" | "total" | "remaining";

/** The words the player shows. */
export interface Words {
  /** What the time reads, per reading, for the hint on the time itself. */
  time: Record<TimeMode, string>;
  play: string;
  pause: string;
  back: string;
  forward: string;
  speed: string;
  /** What the panel says before the name of a step that waits for the reader. */
  turn: string;
  /** The name of the three dots that open a scene's menu. */
  more: string;
  /** The menu's entry that saves the scene as an animated GIF. */
  gif: string;
  /** The menu's entry that turns playing again at the end on and off. */
  loop: string;
  /** What the three dots say while a recording is being made. */
  recording: string;
  missing: string;
  /** What a scene is called, at the head of its panel. */
  scene: string;
  /** What a clip is called, at the head of its panel. */
  clip: string;
}

/** What the player needs to know about the frames it plays. */
export interface Profile {
  /** The frame around the screen, per device. Each must hold one element with the class `mo-screen`. */
  shells: Record<string, string>;
  /** The class that flags a frame as not part of the first version. */
  laterClass: string;
  /** Says which shell a frame is drawn in, from its element. */
  deviceOf: (frame: HTMLElement) => string;
  /** Called each time a frame is put on the screen: the place to anchor things in a screen of fixed height. */
  settle: (screen: HTMLElement) => void;
  /** A selector for where typed words go. */
  line: string;
  /** Reads the words a frame already shows in its line. */
  readLine: (line: HTMLElement) => string;
  /** Writes a part of the words into the line. */
  writeLine: (line: HTMLElement, text: string) => void;
  /** Says what a slide carries with it, given the element it started on. */
  slideTarget: (target: HTMLElement) => HTMLElement;
  /** What rolls on a scroll, by touch and by wheel, as selectors inside the screen. */
  scroll: { touch: string; wheel: string };
  /** Says what stays in place inside a rolling element, if anything does. */
  stick: (rolling: HTMLElement) => Stuck | undefined;
  /**
   * Called once content has rolled, to show what the design shows then. It may give back a function that takes
   * its changes away again, for a frame that is not drawn afresh for each moment.
   */
  // biome-ignore lint/suspicious/noConfusingVoidType: a profile that gives nothing back returns nothing.
  onScroll: (screen: HTMLElement) => void | (() => void);
  /** Names a frame in the strip. */
  describe: (frame: Pick<Frame, "id" | "state">) => string;
  /** What the strip adds for a frame flagged as later. */
  laterText: string;
  /** The words the player shows. */
  words: Words;
}

/** A profile given in part: what differs from the default. */
export type ProfileOptions = Partial<
  Omit<Profile, "shells" | "scroll" | "words">
> & {
  shells?: Record<string, string>;
  scroll?: Partial<Profile["scroll"]>;
  words?: Partial<Words>;
};

/** What `mountScenes` takes. */
export interface MountOptions {
  /** The casts. */
  scenes: Scene[];
  /** The element that receives the figures. */
  into: HTMLElement;
  /** The frames; collected from the whole document when left out. */
  frames?: Frames;
  /** What differs from the default profile. */
  profile?: ProfileOptions;
  /** The id of the one scene to show; otherwise the page's `#hash` chooses. */
  solo?: string;
  /**
   * Whether each scene starts playing by itself: when it first comes into view, or at once when `lazy` is off.
   * On when left out, for a reader who asks for reduced motion too, who sees each step as a cut to its end. A
   * page that would rather such a reader start each scene themselves passes
   * `autoplay: !matchMedia("(prefers-reduced-motion: reduce)").matches`.
   */
  autoplay?: boolean;
  /**
   * Whether a figure works only near the viewport: it draws its frames once it comes near, and its clock runs
   * only while it is in view, pausing when it leaves and going on from there when it comes back. A scene the
   * reader paused stays paused. On when left out; where the browser cannot watch the viewport, it is off. Off,
   * every figure is drawn at once and plays wherever it is, as a story or a visual test needs.
   */
  lazy?: boolean;
  /**
   * Whether to play for a reader who asked for reduced motion: every step is then shown as a cut to its end
   * state, and the scenes still play. As the reader's `prefers-reduced-motion` says when left out.
   */
  reducedMotion?: boolean;
  /** Set when the page is shown in an iframe: it then tells the embedding page how tall it is. See `fitEmbeds`. */
  embedded?: boolean;
  /**
   * Where each figure's title stands. `above`, when left out: a bar over the screen. `below`: the first row of
   * the panel under the screen. The menu's three dots end the title's row in both.
   */
  title?: TitlePlace;
  /**
   * What each figure shows beside its screen: the title's row, the caption's rows and the controls' row, whole
   * or part by part. Everything, when left out. A scene with nothing shown beside it still plays.
   */
  show?: Shown;
  /** How keys are shown over the frames: a sign, when left out, or the letters themselves. */
  keys?: KeysMode;
  /**
   * What is outlined in the frame while a step acts on it: what keys go to, on when left out, and what a click
   * or a tap presses, off when left out.
   */
  outline?: Outline;
  /**
   * Play for practice: a step the scene marks with `practice` waits for the reader to do it on the frame. Left
   * out, every scene plays through as a demonstration.
   */
  practice?: boolean;
  /** Called when the step in view of a scene changes, with the scene's id and the step's index. */
  onStep?: (sceneId: string, index: number) => void;
  /** Called when a scene reaches its end, whether it then starts again or stops, with the scene's id. */
  onEnd?: (sceneId: string) => void;
  /**
   * The speeds a scene can be played at, as how many times faster than it was written: `[0.5, 1, 2]` when left
   * out. A press of the speed goes through them slowest first, and 1, the speed a scene starts at, is always
   * among them.
   */
  speeds?: number[];
  /**
   * Whether every scene starts again at its end, whatever its cast says. Each scene as its cast says when left
   * out: again, unless it says `"loop": false`. The reader can still turn it on and off from the menu.
   */
  loop?: boolean;
  /** An element to fill with the legend of symbols. */
  legend?: HTMLElement;
}

/** What one player is made with: the frames, the profile, and the choices of the page. */
export interface PlayerContext {
  /** The frames by name. */
  frames: Frames;
  /** What the page says about its frames. */
  profile: Profile;
  /** Where the title stands. */
  title?: TitlePlace;
  /** The speeds the scene can be played at. */
  speeds?: number[];
  /** What the figure shows beside its screen. */
  show?: Shown;
  /** How keys are shown over the frame. */
  keys?: KeysMode;
  /** What is outlined in the frame while a step acts on it. */
  outline?: Outline;
  /** Whether a step marked for practice waits for the reader. */
  practice?: boolean;
  /** Whether the scene starts again at its end. What the scene says when left out. */
  loop?: boolean;
  /** Whether each step is shown as a cut to its end state, for a reader who asked for reduced motion. */
  reducedMotion?: boolean;
  /**
   * Whether the figure waits for `prepare` before drawing its frames, showing its first frame as it is until
   * then. It draws them at once when left out.
   */
  deferred?: boolean;
  /** Called when the step in view changes, with its index. */
  onStep?: (index: number) => void;
  /** Called when the scene reaches its end. */
  onEnd?: () => void;
}

/**
 * How keys are shown over a frame. `sign`: a small sign that words are being typed, and a keycap in a corner
 * for a named key. `letters`: a strip of keystrokes just over the frame's line, with the sign, the letters as
 * they arrive, the newest marked, and a named key as a cap after the words typed so far.
 */
export type KeysMode = "sign" | "letters";

/**
 * What is outlined in the frame, in the colour of the interactions, while a step acts on it. `keys`: what typed
 * words and pressed keys go to, the element in focus; on when left out. `click`: what a click or a tap presses,
 * from the press to the end of the step; off when left out.
 */
export interface Outline {
  keys?: boolean;
  click?: boolean;
}

/** What applying a moment to a frame gives back. */
export interface Applied {
  /** Whether words are still arriving in the frame's line. */
  typing: boolean;
  /**
   * What was typed and pressed on the frame so far, in order: letters as they are, keys by their sign, so a
   * typo taken back reads `bikr⌫e`.
   */
  strokes: string;
  /** The frame's line, where words are typed, when the frame has one. */
  line: HTMLElement | null;
  /** What the moment outlines: what keys go to, and what a click pressed when the page asked. */
  outlined: HTMLElement[];
  /** Takes back every change the moment made to the frame. */
  undo: () => void;
}

/** What `drawMarkup` needs to draw markup as it would look in its page. */
export interface Drawing {
  /** The markup, well formed as XML, as `serializeElement` writes it. */
  markup: string;
  /** The page's style rules, as `collectStyles` gathers them. */
  styles: string;
  /** The width of the picture, in pixels. */
  width: number;
  /** The height of the picture, in pixels. */
  height: number;
  /** The attributes of the page's root element, such as its theme, so rules written against the root match. */
  root?: Record<string, string>;
}

/** What `recordGif` needs of a player: its figure, its length, and a way to show any moment of it. */
export interface Recordable {
  /** The figure to record. */
  root: HTMLElement;
  /** How long the scene lasts, in milliseconds. */
  total: number;
  /** Shows the moment at a time from the start. */
  poseAt: (time: number) => void;
  /** Whether the scene starts again at its end. */
  loop?: boolean;
}

/**
 * A slide a scene is shown on, at the size of a deck's slides. `framed`: the whole figure, with its title and
 * caption, centred. `bare`: the screen alone, with the symbols over it, centred and as large as it fits.
 */
export interface Slide {
  /** The slide's width, in pixels. */
  width: number;
  /** The slide's height, in pixels. */
  height: number;
  /** What of the figure the slide shows. `framed` when left out. */
  mode?: "framed" | "bare";
  /** A line over the scene, in the slide's own type. */
  title?: string;
  /** A line under the scene, in the slide's own type. */
  caption?: string;
}

/** How a recording is made. */
export interface RecordOptions {
  /** Pictures per second. Ten for a GIF and thirty for a video when left out. */
  fps?: number;
  /**
   * How many times faster than written the scene plays in the recording: 2 makes a twenty-second scene a
   * ten-second file. As written when left out.
   */
  speed?: number;
  /**
   * Whether a GIF plays again when it ends. As the recorded scene does when left out, and again if it does not
   * say. A video has no such setting: the program that plays it decides.
   */
  loop?: boolean;
  /** The size of the recording, in pixels. The recorded element's own when left out. */
  size?: { width: number; height: number };
  /**
   * A slide to show the scene on, at the slide's size: the recording is then of the slide, with the figure or
   * its screen centred on it. The size, when given too, is the slide's.
   */
  slide?: Slide;
  /** Called after each moment with how far the recording is, from 0 to 1. */
  onProgress?: (done: number) => void;
  /** Draws markup to pixels. The browser's own way when left out. */
  draw?: (drawing: Drawing) => Promise<Uint8ClampedArray | Uint8Array>;
}
