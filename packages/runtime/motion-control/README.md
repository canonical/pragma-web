# motion

`@canonical/motion-control` plays short looping clips of interactions over a page's own HTML frames. A page draws its screens as HTML and names each one with `data-frame`. A cast lists, in order, the frames to show and the interactions that lead from one to the next, and the player draws it as a figure a reader can play, step through and scrub. Each kind of interaction has one symbol, the same in every clip: a finger is a ring, a mouse is a pointer, a key is a keycap. Nothing is redrawn for the animation, so when a frame changes, every clip that uses it changes with it.

The package has two halves. The cast half needs no browser: `checkCasts` reads a list of scenes and says what cannot be played and what a reviewer would question, `listFrameNames` reads the names frames answer to from a catalogue, and `formatReport` writes the outcome as lines to print. The `motion` executable is those three behind one command. The player half runs in a page: `collectFrames` gathers every element that names itself as a frame, `mountScenes` puts one figure per scene on the page and returns the players with two ways to look at them from outside, and `fitEmbeds` gives an iframe the height the page inside it announces.

## Install

```bash
bun add @canonical/motion-control
```

## The 90-second example

Name two frames, and give the clips a place:

```html
<div data-frame="list.rest">…the frame's HTML…</div>
<div data-frame="list.removed">…</div>
<div id="clips"></div>
```

Write one scene and mount it:

```typescript
import { mountScenes, type Scene } from "@canonical/motion-control";
import "@canonical/motion-control/style.css";

const scenes: Scene[] = [
  {
    id: "remove",
    title: "Sliding a row away",
    steps: [
      { frame: "list.rest", hold: 1000, say: "At rest." },
      { do: "slide", on: ".row", to: "end", depth: "deep", say: "A slide all the way to the end." },
      { frame: "list.removed", hold: 2000, say: "Removed, with the way back." },
    ],
  },
];

mountScenes({
  scenes,
  into: document.querySelector("#clips"),
  profile: { slideTarget: (element) => element.closest(".row") ?? element },
});
```

The figure shows the first frame, a finger slides the row to the end, the second frame cuts in, and the clip starts again. Under the screen, one panel names the scene, the frame in view and the interaction while it happens, carries the caption, and holds the controls: back and forward from frame to frame with play between them, a bar to scrub, and at the bar's end the speed, which goes on to the next one as it is pressed, and the time, which reads elapsed, total or remaining as it is pressed. Three dots at the end of the title's row open a menu with a way to save the scene as a GIF.

## Common tasks

### Check casts before they are published

```bash
motion-control check casts.json --frames frames.json
```

The command exits with 1 when something cannot be played, such as a frame that does not exist, and prints a warning for what a reviewer would question, such as an interaction whose effect no frame shows. The frames file is a list of names, or of objects with an `id` and perhaps a `code`. A selector that matches nothing cannot be found without the frames themselves; in a page, `mountScenes(…).audit()` lists each one.

### Tell the player about your frames

The player cannot guess what scrolls, what stays in place while it scrolls, or where typed words go. A profile says so, and only what differs from the default needs saying:

```typescript
mountScenes({
  scenes,
  into,
  profile: {
    shells: { phone: '<div class="phone"><div class="mo-screen"></div></div>' },
    line: ".input .field",
    scroll: { touch: ".list", wheel: ".list" },
    stick: (list) => {
      const head = list.querySelector<HTMLElement>(".heading");
      return head ? { box: list, head } : undefined;
    },
  },
});
```

### Put the title under the screen

The title stands in a bar over the screen, with the menu's three dots at its end; the panel under the screen keeps the frame, the caption and the controls. To have the title as the first row of that panel instead, mount with `title`:

```typescript
mountScenes({ scenes, into, title: "below" });
```

The figure is then one screen with one panel under it.

### Embed one clip in another page

Make a page that mounts with `solo` and `embedded`, and point an iframe at it:

```typescript
mountScenes({ scenes, into, solo: "remove", embedded: true });
```

On the page that holds the iframe, `fitEmbeds()` gives each iframe the height its page announces, so nothing scrolls inside a frame. The two pages find each other whichever loads first. A clip plays only while it is in view, inside an iframe as well (see below).

### Work only near the viewport

A page can hold dozens of figures. Each one draws its frames only once it comes near the viewport, within one viewport's height, and until then shows its first frame as it is, so the page has its height. Its clock runs only while it is in view: it starts by itself the first time, pauses when it leaves, and goes on from where it was when it comes back. A scene the reader paused stays paused, and `autoplay: false` keeps every scene from starting by itself while still pausing one the reader started.

Some hosts need every figure live at once, such as a story in a component workshop or a visual snapshot test. Mount them with `lazy` off:

```typescript
mountScenes({ scenes, into, lazy: false });
```

Every figure is then drawn as it is mounted and, unless `autoplay` is off, plays at once wherever it stands. Where the browser has no `IntersectionObserver`, the player works as if `lazy` were off.

### Play for a reader who asks for reduced motion

For a reader whose system asks for reduced motion (`prefers-reduced-motion: reduce`), the scenes still play, and every movement becomes a cut to where it ends. A frame comes in at full strength, without the dip of the cut; words typed arrive whole; and an interaction shows from its first moment what it does to the frame, with its symbol standing still where it acts: a finger down with its ring, a pointer at its target with its ring, a keycap down, a hold's ring full, a slide's or a scroll's trail drawn to its end. The steps keep their lengths, so captions are read for as long as they are written.

`reducedMotion` sets it for every scene on the page, whatever the reader's system says: `true` to show it, for a review of what such a reader sees, or `false` to play with full motion. A page that would rather such a reader start each scene themselves, as earlier versions did by not starting at all, mounts with `autoplay` off for them:

```typescript
mountScenes({
  scenes,
  into,
  autoplay: !matchMedia("(prefers-reduced-motion: reduce)").matches,
});
```

### Draw a movement as in-between frames

The screen dips and comes back each time a frame comes in, so a reader sees that it changed. A movement drawn as a run of frames, each a little further on, would flicker with a dip at every one. Give those frames `"cut": "none"`, and each comes in at full strength:

```json
[
  { "frame": "sheet.closed", "hold": 800 },
  { "frame": "sheet.opening.1", "hold": 40, "cut": "none" },
  { "frame": "sheet.opening.2", "hold": 40, "cut": "none" },
  { "frame": "sheet.open", "hold": 1200, "cut": "none" }
]
```

The first frame of the run keeps its cut, so the reader still sees where the movement starts.

### Put a clip in one self-contained file

A page that cannot import modules loads `@canonical/motion-control/global`, one classic script that puts the same exports on `globalThis.Motion`. `examples/04-single-file/build.mjs` inlines that script, the stylesheet, the frames and the casts into a single HTML file that makes no requests.

### Choose what a figure shows beside its screen

A figure shows three sections beside its screen: the title's row, the caption's rows, and the controls' row. Each can be hidden whole, or part by part, with `show`:

```typescript
mountScenes({
  scenes,
  into,
  show: {
    title: { kind: false },
    caption: { code: false, count: false },
    timeline: false,
  },
});
```

| Section | Parts |
|---|---|
| `title` | `kind` (Scene or Clip), `about`, `menu` (the three dots). The title itself shows whenever the row does. |
| `caption` | `code`, `frame` (its name), `interaction`, `count` (the step or the chapter), `words` (the caption). |
| `timeline` | `steps` (back, play, forward), `bar`, `speed`, `time`. |

A section left out shows whole; `false` hides it whole. A scene with its controls hidden still plays when it comes into view, and `player.exportGif()` still records it when the menu is hidden.

### Show the keys as they are pressed

Typing shows as a small sign that words are arriving, and a named key as a keycap in a corner of the screen. Keys pressed one after another stay in one row, so each can be read: the newest in the corner, the earlier ones beside it and fainter by age. The row fades once a step that is not a key starts, or 1.5 s after the last press. To show the keys themselves, the way a recording of a screen shows its keystrokes, mount with `keys`:

```typescript
mountScenes({ scenes, into, keys: "letters" });
```

A strip of keystrokes then carries what was typed and pressed on the frame, the newest marked: letters as they are and keys by the sign keyboards print on them, so a typo taken back reads `Fix the bikr⌫e`. A key being pressed stands at the end as a cap with its name. The strip stands just over the frame's line, so the words being typed stay in view, or at the foot of the screen when the frame has no line. `--mo-keys-gap` sets how far over the line, `10px` when left out:

```css
.motion-figure {
  --mo-keys-gap: 24px;
}
```

### Outline what a step acts on

While words arrive or a key is pressed, what they go to, the element in focus, is outlined in the colour of the interactions, so a reader sees where the keys land. A click or a tap can outline what it presses too; it does not unless the page asks:

```typescript
mountScenes({ scenes, into, outline: { keys: true, click: true } });
```

`outline: { keys: false }` turns the first off. The outline is a box drawn over the frame, `.mo-outline` in the stylesheet, so the frame's own styles cannot hide it; the outlined element also carries `data-mo-outline`, for a page that wants to style it as well.

### Choose the speeds a scene can be played at

The speed beside the time goes through half speed, the speed as written and double. To offer others, mount with `speeds`:

```typescript
mountScenes({ scenes, into, speeds: [0.25, 0.5, 2, 4] });
```

A press goes through them slowest first, and 1, the speed a scene starts at, is always among them.

### Play once or again

A scene starts again when it ends, unless its cast says `"loop": false`. To set it for every scene on the page, whatever the casts say, mount with `loop`:

```typescript
mountScenes({ scenes, into, loop: false });
```

The reader can still turn it on and off for one scene with Loop in the menu behind the three dots, and a script with `player.setLoop(true)`. A GIF saved from the scene does the same as the scene: it plays again, or once and stops on its last picture. `recordGif` takes `loop` to choose for the file alone. A video has no such setting; the program that plays it decides.

### Show what is hovered, pressed and focused

A clip has no real pointer and no real focus, so a page's `:hover`, `:active`, `:focus` and `:visited` rules never apply in it as they would for a reader. The player works the states out from the steps and marks the frame's elements instead, and when scenes are mounted it gives the page a twin of each of those rules that answers to the marks. A page's CSS needs no change.

| State | Mark | When |
|---|---|---|
| `:hover` | `data-mo-hover` | On the target the mouse pointer rests on, and on what holds it. Never by touch. |
| `:active` | `data-mo-active` | On the target of a click or a tap while it is pressed, and of a hold, a slide or a drag for the whole step. |
| `:focus` | `data-mo-focus` | On the last thing clicked, tapped or held that can hold the focus, or on the line while words are typed. It stays until the next one. |
| `:focus-visible` | `data-mo-focus-visible` | With the focus, when it came from typing or is on a field words go into. |
| `:focus-within` | `data-mo-focus-within` | On what is focused and on everything that holds it. |
| `:visited` | `data-mo-visited` | On a link once a click or a tap has pressed it or something inside it, for the rest of the scene. |

A frame can carry a mark in its own markup, to be drawn in that state from the start: `<button data-mo-hover>`.

The twins are made from the stylesheets the page may read, as a recording is. The pointer's hover follows the steps, not what is under it: when a wheel rolls the page under a resting pointer, the hover stays on the element the pointer was moved to.

### Let the reader do a step

A scene can stop at a tap, a click or a hold and wait for the reader to do it on the frame. Mark the step in the cast, and mount for practice:

```json
{ "do": "tap", "on": ".row.focus", "practice": true, "say": "Tap the task to open it." }
```

```typescript
mountScenes({ scenes, into, practice: true });
```

The scene plays up to the step, shows its symbol where the press is wanted, says it is the reader's turn, and goes on when they press what the step aims at. Without `practice` in the mount, the same cast plays through as a demonstration.

### Follow a scene from the page, and take it down

`onStep` and `onEnd` say where a scene is; `destroy` stops every scene, takes the figures off the page and stops listening to the window and watching the viewport.

```typescript
const mounted = mountScenes({
  scenes,
  into,
  onStep: (sceneId, index) => console.log(sceneId, index),
  onEnd: (sceneId) => console.log(sceneId, "ended"),
});
mounted.destroy();
```

### Draw scenes with a renderer of your own

The player on the page is one renderer over layers that need none. A renderer of another kind, a component of a framework for instance, uses the same layers and draws what they describe.

| Entry | What it holds | Needs a browser |
|---|---|---|
| `@canonical/motion-control/cast` | The cast's types, how long a step lasts, the checker. | No |
| `@canonical/motion-control/timeline` | A scene laid out in time: `buildTimeline`, `locateTime`, `findKeyframe`, `stepKeyframe`, `advanceClock`. | No |
| `@canonical/motion-control/moment` | `describeMoment`: for a step and a progress, the frame in view, the symbols and where they are, what the step changes in the frame, the states, and what the panel reads. | No |
| `@canonical/motion-control/gif` | The GIF encoder. | No |
| `@canonical/motion-control/dom` | `applyMoment`, which makes a frame show a moment and gives back a function that undoes it; `drawSprites`; the state rules; the recorder; the player itself. | Yes |

```typescript
import { describeMoment } from "@canonical/motion-control/moment";
import { buildTimeline, locateTime } from "@canonical/motion-control/timeline";

const timeline = buildTimeline(scene, (frameName) => "");
const { index, progress } = locateTime(timeline, 1200);
const moment = describeMoment(index, progress, { timeline, measure, rightToLeft: false, label, scroll });
```

`measure` says where an aim lands in the layer the symbols are drawn in; it is the one thing a description needs from the page. These entries are new and may still change shape before 1.0.

### Look at one moment of a clip

A headless browser does not advance a clip's clock reliably, so a screenshot taken after a wait proves nothing. Show the moment directly, then look:

```typescript
const mounted = mountScenes({ scenes, into });
mounted.pose("remove", 1, 0.6); // the second step of "remove", at 60% of its duration
```

### Save a scene as a GIF

The three dots at the end of the title's row open a menu, and its first entry is Download as GIF. It records the scene from its first moment to its last, ten pictures a second, and hands the reader `<scene id>.gif`: the screen and the panel, without the controls, playing again when it ends if the scene does. To get the bytes without the menu, ask the player:

```typescript
const mounted = mountScenes({ scenes, into });
const bytes = await mounted.players[0].exportGif((done) => console.log(done));
```

The recording draws the figure with the page's own style rules, and it can only read the rules of stylesheets the page may read: serve the page over HTTP, and keep the stylesheets on the page's own origin or served with CORS headers. A font fetched from another site is not drawn, and text then shows in a font the browser already has. A page inside a sandbox that forbids downloads still records, but the menu's entry saves nothing there; use `exportGif` and do with the bytes what the sandbox allows.

### Record a scene as a video, at any size and speed

`recordGif` and `recordVideo` record any element that shows a scene's moments: a player's figure, or a slide built round one. Both take the pictures per second, how many times faster than written the scene plays, and the size of the file:

```typescript
import { recordVideo } from "@canonical/motion-control/dom";

const bytes = await recordVideo(mounted.players[0], {
  size: { width: 3840, height: 2400 },
  speed: 2,
  fps: 30,
});
```

To record a scene for a slide deck, give a `slide` in place of a size: the recording is then of a slide of that size, with the scene centred on it and scaled to fill it, a title over it and a caption under it. A `framed` slide shows the whole figure; a `bare` one shows the screen alone, with the symbols over it.

```typescript
const bytes = await recordVideo(mounted.players[0], {
  slide: { width: 3840, height: 2400, mode: "bare", title: "Sliding a task away" },
  speed: 2,
});
```

The slide is laid out by the stylesheet's `.mo-slide` rules, in hundredths of its height, so a slide is the same at any size; `--mo-slide-paper` and `--mo-slide-ink` set its colours.

The video is H.264 in an MP4 file, which presentation software and video players open. It is encoded by the browser's own encoder, so it records where the browser offers one, as Chrome and Edge do; elsewhere `recordVideo` says it cannot, and `recordGif` records the same scene. The file is written by `writeMp4` (`@canonical/motion-control/video`), which needs no browser.

## Reference

Every export carries a doc comment, and the types say the rest: `Scene` and `Step` for a cast, `Profile` for what a page says about its frames, `MountOptions` for `mountScenes`. A cast as JSON is described by `@canonical/motion-control/cast.schema.json`. The stylesheet reads its colours from custom properties, each with a fallback: `--mo` for the interaction layer, `--mo-paper` and `--mo-rule` for the screen and the legend, and `--mo-bg`, `--mo-fg` and `--mo-edge` for the panel and the frame round a figure.

`examples/` sets the same four scenes up four ways: a script tag, a module import, clips in iframes, and one self-contained file.

## Stability

The version is below 1.0: the cast format, the profile and the exports can change between minor versions.

## License

MIT
