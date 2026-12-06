import type { FrameStep, Scene } from "../cast/index.js";
import {
  describeAction,
  describeMoment,
  type Measure,
  type MomentContext,
} from "../moment/index.js";
import {
  advanceClock,
  buildTimeline,
  findKeyframe,
  locateTime,
  stepKeyframe,
  type Timeline,
} from "../timeline/index.js";
import applyMoment from "./applyMoment.js";
import assertPresent from "./assertPresent.js";
import {
  PAUSE_SIGN,
  PLAY_SIGN,
  PRACTICE_AT,
  SPEEDS,
  TIME_MODES,
} from "./constants.js";
import drawSprites from "./drawSprites.js";
import formatSpeed from "./formatSpeed.js";
import formatTime from "./formatTime.js";
import listHidden from "./listHidden.js";
import makeElement from "./makeElement.js";
import readLayerBox from "./readLayerBox.js";
import recordGif from "./recordGif.js";
import saveFile from "./saveFile.js";
import type { Frames, PlayerContext, Profile, TimeMode } from "./types.js";

/**
 * Plays one scene: a figure with a screen, a layer for the symbols of interactions, a strip that names what is
 * in view, and a bar to play, step and scrub.
 *
 * Every step is drawn from its progress alone. `pose` rebuilds the screen from the frame in view and draws the
 * step at a fraction of its duration, so playing, pausing, stepping and scrubbing are one operation, and any
 * moment can be shown directly.
 *
 * What a moment holds is worked out by `describeMoment`, and when each step happens by the timeline; this
 * class draws the one on the page and runs the clock of the other.
 *
 * @note Impure: it builds and changes elements of the page, and listens to the reader.
 */
export default class Player {
  /** The scene being played. */
  readonly scene: Scene;
  /** The figure put on the page. */
  readonly root: HTMLElement;
  /** The element that shows the frame in view. */
  readonly screen: HTMLElement;
  /** The scene laid out in time. */
  readonly timeline: Timeline;
  /** How long each step lasts, in milliseconds. */
  readonly durations: number[];
  /** How long the scene lasts, in milliseconds. */
  readonly total: number;
  /** Whether the scene is playing. */
  playing = false;
  /** The step in view. */
  at = 0;
  /** The moment in view, in milliseconds from the start. */
  clock = 0;
  /** How fast the clock runs. */
  speed = 1;
  /** The speeds a press of the speed goes through, slowest first. */
  readonly speeds: number[];
  /** Whether the scene starts again at its end; `setLoop` changes it. */
  loop: boolean;
  /** What the time under the clip reads: how far in, how long in all, or how much is left. */
  timeMode: TimeMode = "elapsed";
  /** The step that waits for the reader to do it themselves, when one does. */
  awaiting: number | undefined;
  /** Whether the frames have been drawn: at once, or for a deferred figure, once `prepare` has run. */
  prepared = false;
  /** Whether the clock was stopped by `suspend` rather than by the reader, so `resume` starts it again. */
  suspended = false;

  private readonly frames: Frames;
  private readonly profile: Profile;
  private readonly context: PlayerContext;
  private readonly layer: HTMLElement;
  private readonly bar: HTMLElement;
  private readonly playButton: HTMLElement;
  private readonly timeButton: HTMLElement;
  private moment = 0;
  private readonly strip: Record<
    "code" | "name" | "pattern" | "count" | "say",
    HTMLElement
  >;
  private run = 0;
  private practised = -1;

  /**
   * @param scene - The scene to play. Its first step must show a frame.
   * @param into - The element that receives the figure.
   * @param context - The frames by name, the profile of the page, where the title stands (in a bar above the
   * screen, which is the default, or in the panel below it), the speeds a scene can be played at, what the
   * figure shows beside its screen, whether steps marked for practice wait for the reader, and what to call
   * when the step in view changes or the scene ends.
   * @throws When the scene has no steps or does not start on a frame.
   */
  constructor(scene: Scene, into: HTMLElement, context: PlayerContext) {
    this.scene = scene;
    this.frames = context.frames;
    this.profile = context.profile;
    this.context = context;
    this.timeline = buildTimeline(scene, (name) => this.readLineOf(name));
    this.durations = this.timeline.durations;
    this.total = this.timeline.total;
    this.loop = context.loop ?? this.timeline.loop;
    const device = scene.device ?? "phone";
    const words = this.profile.words;
    const about = scene.about
      ? ` · ${scene.about.kind}: ${scene.about.name}`
      : "";
    // One framed object: the screen, and under it a panel on one grid of three columns. Each row of the panel
    // puts a short token first, what it is about second, and a value at the end: the title, the frame in view,
    // the caption, the controls. The name of an interaction can be long, so it shares the frame's cell and
    // keeps to its end, where the third column's values end too.
    //
    // The title row stands over the screen, as a bar on the same grid, unless the page asks for it below.
    //
    // The row of the title ends with three dots: the menu of what else a reader can do with the scene. The
    // controls are the last row, on the same columns: back, play and forward in the first, the timeline in the
    // second, and at the timeline's end what is read off it: the speed and the time.
    const above = context.title !== "below";
    // A scene starts as written, so that speed is always among the ones offered.
    this.speeds = [...new Set([1, ...(context.speeds ?? SPEEDS)])].sort(
      (one, other) => one - other,
    );
    const title = `<span class="mo-kind">${scene.clip ? words.clip : words.scene}</span><span class="mo-head"><a class="mo-title" href="#${scene.id}">${scene.title}</a><span class="mo-about">${about}</span></span><span class="mo-opt"><button type="button" class="mo-more" title="${words.more}" aria-label="${words.more}" aria-expanded="false">⋮</button><span class="mo-menu" hidden><button type="button" class="mo-gif">${words.gif}</button><button type="button" class="mo-loop" aria-pressed="${this.loop}">${words.loop}</button></span></span>`;
    const frame =
      '<span class="mo-code"></span><span class="mo-frame"><span class="mo-name"></span><span class="mo-pat"></span></span>';
    const caption =
      '<span class="mo-count"></span><span class="mo-say"></span>';
    const controls = `<span class="mo-nav"><button type="button" class="mo-st" data-d="-1" title="${words.back}" aria-label="${words.back}">←</button><button type="button" class="mo-pp" title="${words.play}" aria-label="${words.play}">${PLAY_SIGN}</button><button type="button" class="mo-st" data-d="1" title="${words.forward}" aria-label="${words.forward}">→</button></span><span class="mo-tl"></span><span class="mo-read"><button type="button" class="mo-speed" title="${words.speed}">${formatSpeed(this.speed)}</button><button type="button" class="mo-time"></button></span>`;
    const rule = '<i class="mo-rule"></i>';
    const foot = '<i class="mo-rule mo-foot"></i>';
    const shell = `<div class="mo-stage">${this.profile.shells[device] ?? this.profile.shells.phone}</div>`;
    this.root = makeElement(
      "figure",
      `motion-figure mo-${device}${scene.clip ? " mo-clip" : ""}${above ? " mo-title-above" : ""}${listHidden(
        context.show,
      )
        .map((hidden) => ` ${hidden}`)
        .join("")}`,
      above
        ? `<div class="mo-meta mo-top">${title}</div>${shell}<figcaption class="mo-meta">${frame}${caption}${foot}${controls}</figcaption>`
        : `${shell}<figcaption class="mo-meta">${title}${rule}${frame}${caption}${foot}${controls}</figcaption>`,
    );
    this.root.id = scene.id;
    into.appendChild(this.root);
    this.screen = this.part(".mo-screen");
    this.layer = makeElement("div", "mo-layer");
    const stage = assertPresent(this.screen.parentElement, "the shell");
    stage.style.position = "relative";
    stage.appendChild(this.layer);
    this.bar = this.part(".mo-tl");
    this.playButton = this.part(".mo-pp");
    this.strip = {
      code: this.part(".mo-code"),
      name: this.part(".mo-name"),
      pattern: this.part(".mo-pat"),
      count: this.part(".mo-count"),
      say: this.part(".mo-say"),
    };
    this.timeButton = this.part(".mo-time");
    this.timeline.steps.forEach((step, index) => {
      const segment = makeElement(
        "span",
        `mo-seg${step.chapter ? " mo-ch" : ""}`,
        "<i></i>",
      );
      segment.style.flexGrow = String(this.durations.at(index));
      segment.title = "frame" in step ? step.frame : describeAction(step);
      this.bar.appendChild(segment);
    });
    this.listen();
    if (context.deferred) {
      // Until it is prepared, the figure shows its first frame as it is: it takes its place on the page, and
      // nothing is measured, fitted or described.
      this.render((this.timeline.steps[0] as FrameStep).frame);
    } else {
      this.prepare();
    }
  }

  /**
   * Draws the scene's frames, once: fits the screen to the tallest and shows the first moment. A figure that is
   * not deferred is prepared as it is made; every method that shows a moment prepares it first.
   */
  prepare(): void {
    if (this.prepared) return;
    this.prepared = true;
    this.fit();
    this.pose(0, 0);
  }

  /**
   * Gives the screen one height for the whole scene, that of its tallest frame, so nothing jumps between frames.
   * Call it again when fonts arrive or the page changes width.
   */
  fit(): void {
    this.screen.style.height = "auto";
    let tallest = 0;
    for (const index of this.timeline.keyframes) {
      const frame =
        this.frames[(this.timeline.steps[index] as FrameStep).frame];
      if (frame === undefined) continue;
      this.screen.innerHTML = frame.html;
      tallest = Math.max(tallest, this.screen.offsetHeight);
    }
    this.screen.style.height = `${tallest}px`;
  }

  /**
   * Shows one step at a fraction of its duration.
   *
   * @param index - The step.
   * @param progress - From 0, its start, to 1, its end.
   */
  pose(index: number, progress: number): void {
    assertPresent(this.timeline.steps.at(index), `step ${index + 1}`);
    this.prepare();
    const key = this.timeline.steps[
      findKeyframe(this.timeline, index)
    ] as FrameStep;
    // The frame first: where a step's symbols land is measured on it.
    this.render(key.frame);
    const moment = describeMoment(index, progress, this.describing());
    const applied = applyMoment(
      this.screen,
      moment,
      this.profile,
      this.context.outline,
    );
    this.screen.style.opacity = String(moment.fade);
    drawSprites(this.layer, moment.sprites, {
      typing: applied.typing,
      strokes: applied.strokes,
      outlined: applied.outlined,
      keys: this.context.keys,
      line: applied.line,
    });
    Array.from(this.bar.children).forEach((segment, position) => {
      const done =
        position < index ? 100 : position === index ? progress * 100 : 0;
      (segment.firstElementChild as HTMLElement).style.width = `${done}%`;
    });
    this.strip.code.textContent = moment.strip.code;
    this.strip.name.textContent = moment.strip.name;
    this.strip.count.textContent = moment.strip.count;
    this.strip.say.textContent = moment.strip.say;
    this.strip.pattern.textContent =
      this.awaiting === index
        ? `${this.profile.words.turn} · ${moment.strip.pattern}`
        : moment.strip.pattern;
    this.strip.pattern.style.opacity = String(moment.strip.patternOpacity);
    this.moment = moment.time;
    this.writeTime();
    if (index !== this.at) {
      this.at = index;
      this.context.onStep?.(index);
    }
  }

  /**
   * Shows the moment at a time from the start of the scene.
   *
   * @param time - In milliseconds. Past the end, the last moment is shown.
   */
  poseAt(time: number): void {
    const { index, progress } = locateTime(this.timeline, time);
    this.pose(index, progress);
    this.clock =
      (this.timeline.starts[index] as number) +
      progress * (this.durations[index] as number);
  }

  /** Starts the clock. At the end the scene starts again, unless it is set not to loop. */
  play(): void {
    this.suspended = false;
    if (this.playing) return;
    this.prepare();
    this.playing = true;
    this.showPlaying();
    this.run += 1;
    const run = this.run;
    let last = performance.now();
    const tick = (now: number): void => {
      if (run !== this.run) return;
      const ticked = advanceClock(
        { ...this.timeline, loop: this.loop },
        this.clock,
        now - last,
        this.speed,
      );
      last = now;
      if (ticked.ended || ticked.looped) {
        this.practised = -1;
        this.context.onEnd?.();
      }
      if (ticked.ended) {
        this.poseAt(ticked.clock);
        this.pause();
        return;
      }
      if (this.waitsAt(ticked.clock)) return;
      this.poseAt(ticked.clock);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /**
   * Makes the scene start again at its end, or stop there, from now on. The menu's entry says which.
   *
   * @param on - Whether the scene starts again at its end.
   */
  setLoop(on: boolean): void {
    this.loop = on;
    this.part(".mo-loop").setAttribute("aria-pressed", String(on));
  }

  /** Stops the clock where it is. */
  pause(): void {
    this.suspended = false;
    this.playing = false;
    this.run += 1;
    this.showPlaying();
  }

  /**
   * Stops the clock where it is, as `pause` does, but only while the scene plays, and remembers that it was
   * playing: for a figure that leaves the viewport. A scene the reader paused is left as it is.
   */
  suspend(): void {
    if (!this.playing) return;
    this.pause();
    this.suspended = true;
  }

  /** Starts the clock again from where `suspend` stopped it; a scene stopped any other way stays as it is. */
  resume(): void {
    if (this.suspended) this.play();
  }

  /**
   * Goes to the next or the previous keyframe, shown settled, and pauses.
   *
   * @param direction - 1 for the next frame of the sequence, -1 for the previous one. Going back from the middle
   * of an interaction returns first to the frame it started from. Both wrap at the ends.
   */
  goToKeyframe(direction: 1 | -1): void {
    this.pause();
    this.release();
    const index = stepKeyframe(this.timeline, this.at, direction);
    this.pose(index, 1);
    this.clock =
      (this.timeline.starts[index] as number) +
      (this.durations[index] as number) * 0.999;
  }

  /**
   * Finds what the scene points at that is not there.
   *
   * @returns One sentence per frame that does not exist, and per interaction whose target matches nothing in the
   * frame it acts on.
   */
  audit(): string[] {
    const found: string[] = [];
    this.timeline.steps.forEach((step, index) => {
      const where = `${this.scene.id}, step ${index + 1}`;
      if ("frame" in step) {
        if (this.frames[step.frame] === undefined) {
          found.push(`${where}: no frame is named ${step.frame}.`);
        }
        return;
      }
      if (step.on === undefined) return;
      const key = this.timeline.steps[
        findKeyframe(this.timeline, index)
      ] as FrameStep;
      this.render(key.frame);
      if (this.screen.querySelector(step.on) === null) {
        found.push(`${where}: ${step.on} matches nothing in ${key.frame}.`);
      }
    });
    this.poseAt(this.clock);
    return found;
  }

  /**
   * Stops the scene and takes its figure off the page. The player is of no use afterwards.
   */
  destroy(): void {
    this.pause();
    this.root.remove();
  }

  /**
   * Records the scene as an animated GIF, from its first moment to its last, and leaves the player paused where
   * it was.
   *
   * @param onProgress - Called with how far the recording is, from 0 to 1.
   * @returns The bytes of the GIF.
   */
  async exportGif(onProgress?: (done: number) => void): Promise<Uint8Array> {
    const moment = this.clock;
    this.pause();
    try {
      return await recordGif(this, { onProgress });
    } finally {
      this.poseAt(moment);
    }
  }

  private part(selector: string): HTMLElement {
    return assertPresent(
      this.root.querySelector<HTMLElement>(selector),
      selector,
    );
  }

  /** What describing a moment needs to know about this page, as it stands now. */
  private describing(): MomentContext {
    // Places are measured on the page and drawn in the layer, which something round the figure may scale.
    const measure: Measure = (aim, fallback = [0.5, 0.5]) => {
      const layer = readLayerBox(this.layer);
      const target =
        (aim.on ? this.screen.querySelector<HTMLElement>(aim.on) : null) ??
        this.screen;
      const box = target.getBoundingClientRect();
      const [fx, fy] = aim.at ?? fallback;
      return {
        x: (box.left - layer.left + box.width * fx) / layer.scale,
        y: (box.top - layer.top + box.height * fy) / layer.scale,
        width: layer.width,
        height: layer.height,
      };
    };
    return {
      timeline: this.timeline,
      measure,
      rightToLeft: getComputedStyle(this.screen).direction === "rtl",
      scroll: this.profile.scroll,
      reduced: this.context.reducedMotion === true,
      label: (name) => {
        const frame = this.frames[name] ?? { id: name, state: "" };
        const later = "later" in frame && frame.later;
        return {
          code: "code" in frame ? frame.code : "",
          name:
            this.profile.describe(frame) +
            (later ? ` · ${this.profile.laterText}` : ""),
        };
      },
    };
  }

  // A step marked for practice waits for the reader: the scene stops where the symbol shows what to do, and goes
  // on when the reader does it on the frame.
  private waitsAt(clock: number): boolean {
    const { index } = locateTime(this.timeline, clock);
    const step = this.timeline.steps[index];
    if (
      !this.context.practice ||
      step === undefined ||
      "frame" in step ||
      !step.practice ||
      index <= this.practised
    ) {
      return false;
    }
    this.awaiting = index;
    this.root.classList.add("mo-awaiting");
    this.pause();
    this.pose(index, PRACTICE_AT);
    this.clock =
      (this.timeline.starts[index] as number) +
      (this.durations[index] as number) * PRACTICE_AT;
    return true;
  }

  /** Lets go of a step that was waiting for the reader. */
  private release(): void {
    this.awaiting = undefined;
    this.root.classList.remove("mo-awaiting");
  }

  /** Makes the play button say what a press of it does now. */
  private showPlaying(): void {
    const word = this.playing
      ? this.profile.words.pause
      : this.profile.words.play;
    this.playButton.innerHTML = this.playing ? PAUSE_SIGN : PLAY_SIGN;
    this.playButton.title = word;
    this.playButton.setAttribute("aria-label", word);
  }

  private listen(): void {
    // The menu: one more thing a reader can do with a scene, behind three dots so the bar stays plain.
    const more = this.part(".mo-more");
    const menu = this.part(".mo-menu");
    const gif = this.part(".mo-gif");
    const loop = this.part(".mo-loop");
    const open = (shown: boolean): void => {
      menu.hidden = !shown;
      more.setAttribute("aria-expanded", String(shown));
    };
    more.addEventListener("click", () => open(menu.hidden !== false));
    // The menu stays open, so the reader sees the entry change.
    loop.addEventListener("click", () => this.setLoop(!this.loop));
    gif.addEventListener("click", () => {
      open(false);
      const words = this.profile.words;
      more.textContent = "0%";
      more.title = words.recording;
      void this.exportGif((done) => {
        more.textContent = `${Math.round(done * 100)}%`;
      })
        .then((bytes) => saveFile(bytes, `${this.scene.id}.gif`, "image/gif"))
        // A recording can fail where a page may not draw to a canvas. The reader gets the dots back; whoever
        // looks at the console gets the reason.
        .catch((error: unknown) => {
          console.error("motion: the scene could not be recorded.", error);
        })
        .finally(() => {
          more.textContent = "⋮";
          more.title = words.more;
        });
    });
    this.playButton.addEventListener("click", () => {
      if (this.playing) this.pause();
      else this.play();
    });
    for (const button of this.root.querySelectorAll<HTMLElement>(".mo-st")) {
      button.addEventListener("click", () =>
        this.goToKeyframe(button.dataset.d === "1" ? 1 : -1),
      );
    }
    // The time reads elapsed first; a press goes on to total, then remaining, then round again.
    this.timeButton.addEventListener("click", () => {
      const next = (TIME_MODES.indexOf(this.timeMode) + 1) % TIME_MODES.length;
      this.timeMode = assertPresent(TIME_MODES.at(next), "a reading of time");
      this.writeTime();
    });
    // The speed reads beside the time; a press goes on to the next one offered, then round again.
    const speed = this.part(".mo-speed");
    speed.addEventListener("click", () => {
      const next = (this.speeds.indexOf(this.speed) + 1) % this.speeds.length;
      this.speed = assertPresent(this.speeds.at(next), "a speed");
      speed.textContent = formatSpeed(this.speed);
    });
    // A press on the frame is the reader doing a step that waits for them, when it lands on what the step aims
    // at; a step that aims at nothing takes a press anywhere.
    this.screen.addEventListener("click", (event) => {
      const index = this.awaiting;
      if (index === undefined) return;
      const step = this.timeline.steps[index] as { on?: string };
      const pressed = event.target as Element;
      if (step.on !== undefined && pressed.closest(step.on) === null) return;
      this.practised = index;
      this.release();
      this.play();
    });
    // The bar is a scrubber: press or drag anywhere on it.
    const scrub = (event: PointerEvent): void => {
      const box = this.bar.getBoundingClientRect();
      const fraction = (event.clientX - box.left) / (box.width || 1);
      this.poseAt(Math.max(0, Math.min(0.9999, fraction)) * this.total);
    };
    this.bar.addEventListener("pointerdown", (event) => {
      this.pause();
      this.release();
      this.bar.setPointerCapture(event.pointerId);
      scrub(event);
      this.bar.onpointermove = scrub;
    });
    this.bar.addEventListener("pointerup", () => {
      this.bar.onpointermove = null;
    });
  }

  private readLineOf(frameName: string): string {
    const frame = this.frames[frameName];
    if (frame === undefined) return "";
    const line = makeElement("div", "", frame.html).querySelector<HTMLElement>(
      this.profile.line,
    );
    return line === null ? "" : this.profile.readLine(line);
  }

  private render(frameName: string): void {
    const frame = this.frames[frameName];
    this.screen.innerHTML =
      frame === undefined
        ? `<p style="padding: 16px">${this.profile.words.missing} ${frameName}.</p>`
        : frame.html;
    this.screen.classList.toggle(
      this.profile.laterClass,
      frame?.later === true,
    );
    this.profile.settle(this.screen);
  }

  private writeTime(): void {
    this.timeButton.textContent = formatTime(
      this.timeMode,
      this.moment,
      this.total,
    );
    this.timeButton.title = this.profile.words.time[this.timeMode];
  }
}
