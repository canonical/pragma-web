# @canonical/react-motion-control

React components that play `@canonical/motion-control` scenes over an application's own components: a scene in the page, a hint beside the thing it explains, and what a tour over the whole page is made of.

A frame is a React subtree: the real component with the props and the data of one state. A scene says which frames to show and which interaction leads from one to the next. Nothing is redrawn for the tutorial, so it looks like the product and changes with it.

## Install

```bash
bun add @canonical/react-motion-control @canonical/motion-control
```

Load both stylesheets once in the application:

```typescript
import "@canonical/motion-control/style.css";
import "@canonical/react-motion-control/style.css";
```

## Use

```tsx
import { MotionScene } from "@canonical/react-motion-control";

const scene = {
  id: "remove",
  title: "Sliding a task away",
  steps: [
    { frame: "list.rest", hold: 900, say: "Task 3 is selected." },
    { do: "slide", on: ".row.on", to: "end", depth: "deep", say: "A slide all the way to the end." },
    { frame: "list.removed", hold: 1800, say: "Removed, with the way back." },
  ],
};

<MotionScene scene={scene} profile={{ slideTarget: (target) => target.closest(".row") ?? target }}>
  <MotionScene.Frame name="list.rest" code="L1">
    <TaskList tasks={tasks} selected={2} />
  </MotionScene.Frame>
  <MotionScene.Frame name="list.removed" code="L2">
    <TaskList tasks={tasks} removed={{ at: 2, notice: "Removed · Undo" }} />
  </MotionScene.Frame>
</MotionScene>;
```

| Component | For |
|---|---|
| `MotionScene` | A scene or a clip in the page, with its panel and controls. `show` hides the title's row, the caption's rows or the controls' row, whole or part by part; `titlePlace="below"` puts the title in the panel. |
| `MotionHint` | A small scene that shows the screen and the words of its caption, and nothing else. |
| `MotionSlide` | A scene on a slide of a deck, at the slide's full size: the whole figure or the screen alone, centred and scaled to fill it, with a title over it and a caption under it. |
| `MotionProvider` | What every scene below it takes when it leaves it out (or, with `force`, whatever it says), and a way for a tool beside the page to watch each scene and move it. |
| `useMotion` | What they are made of: the scene's position, what it shows there, and the ways to move it, for a figure of another shape. |

Every frame of a scene is on the page at once, laid on top of the others, so each has its data and its size from the start; only the frame in view shows and can be reached.

### Keys

Typing shows as a small sign that words are arriving. With `keys="letters"`, a strip of keystrokes stands just over the frame's line: the letters as they arrive, the newest marked, and a named key such as Enter, Backspace or Escape as a cap after them. `--mo-keys-gap` on the figure sets how far over the line it stands.

### Slides for a deck

The three dots of a scene open a menu whose second entry, Export slide…, records the scene on a slide and hands the reader the file. The form asks for the slide's size, from the usual ones or typed in, whether it shows the whole figure or the screen alone, its title and caption, how many times faster than written the scene plays, the file, an MP4 video or an animated GIF, and the pictures a second. A video is encoded by the browser's own encoder, so it records where the browser offers one, as Chrome and Edge do; elsewhere the form says it cannot, and a GIF records the same slide.

`MotionSlide` shows the same slide in a page, at its full size; the page scales what holds it to show it smaller.

```tsx
<MotionSlide scene={scene} width={1920} height={1080} mode="bare" title="Fixing a typo" keys="letters">
  {frames}
</MotionSlide>
```

### Outline

While keys are typed or pressed, what they go to is outlined in the colour of the interactions. `outline={{ click: true }}` outlines what a click or a tap presses as well; `outline={{ keys: false }}` turns the first off.

### Play once or again

A scene starts again at its end unless its cast says `"loop": false`. `loop` sets it whatever the cast says, and Loop in the menu behind the three dots lets the reader turn it on and off; the reader's choice wins. A GIF saved from the menu plays again or once as the scene does. `useMotion` gives `loop` and `setLoop` for an application that draws its own controls.

```tsx
<MotionScene scene={scene} loop={false}>…</MotionScene>
```

### Only near the viewport

A page can hold dozens of scenes. Each is described and drawn only once its screen comes near the viewport, and until then its frames show as they are. Its clock runs only while it is in view: it starts by itself the first time, pauses when it leaves, and goes on from where it was when it comes back. A scene the reader paused stays paused; `autoPlay={false}` keeps a scene from starting by itself; turned on later, as for a slide of a deck when it comes up (`autoPlay={isActive}`), the scene starts then, and each time it is turned on again after it was off; a scene that played once and still stands at its end then plays from its start.

A story, a visual snapshot test, or any host that needs every scene live at once turns this off; each scene is then drawn at once and plays wherever it stands. Where the browser has no `IntersectionObserver`, it is off already.

```tsx
<MotionScene scene={scene} lazy={false}>…</MotionScene>
```

This package's own stories turn it off.

### Reduced motion

For a reader who asks for reduced motion, a scene still plays, and every movement becomes a cut to where it ends: a frame comes in at full strength, words arrive whole, and each interaction shows its end at once, its symbol standing still where it acts. `reducedMotion` sets it whatever the reader's system says, `true` to see what such a reader sees and `false` for full motion. To let such a reader start each scene themselves instead, pass `autoPlay={!matchMedia("(prefers-reduced-motion: reduce)").matches}`.

### Defaults for every scene, and a tool beside the page

`MotionProvider` sets `reducedMotion`, `lazy`, `autoPlay` and `show` for every scene below it, so a whole page sets them once; a scene's own prop wins over it. With `force`, the provider's settings win over the scenes' own props instead (for `show`, what it hides is hidden on top of what the scene hides), as a tool that shows every scene one way needs; under several forcing providers the outermost wins, so a tool round the page beats a provider a story puts inside it. A provider that forces `autoPlay={false}` keeps every scene below from starting its clock until it is told to play, as a tool that shows each scene at one fixed moment needs.

Its `onMotion` is called with an id, the scene and what `useMotion` gives for it: once the scene is laid out in time, again whenever it moves on, and with `null` once the scene is gone. The id names one use of the scene, so two figures of one cast are two entries, and a tool keeps a map by id and deletes an entry on `null`. What it is handed moves the scene with `play`, `pause`, `seek`, `stepKeyframe`, `cycleSpeed` and `setLoop`. It also says how the scene plays, among which `reducedMotion`: whether it plays as cuts, whoever decided it. A provider inside another tells both, its own listener first. A listener may be written inline or set state: the scenes do not draw again when it changes. `@canonical/storybook-addon-motion-control` is such a tool.

```tsx
const scenes = new Map();

<MotionProvider
  reducedMotion
  lazy={false}
  onMotion={(id, scene, motion) =>
    motion ? scenes.set(id, { scene, motion }) : scenes.delete(id)
  }
>
  <MotionScene scene={scene}>…</MotionScene>
</MotionProvider>;
```

### Practice

A tap, a click or a hold that the scene marks with `practice: true` waits for the reader to do it on the frame, when the component is given `practice`:

```tsx
<MotionScene scene={scene} practice>…</MotionScene>
```

The frame is the application's real component, so the press lands on its real controls.

### A tour over the page

The package has no tour component: a tour is the application's own dialog, words and way of closing. The Storybook has one made of `MotionScene` as a recipe, with its source on the page, under Documentation, Recipes.

### States from one place

Keep the states of a component in a module of their own, as props per frame name, and build the frames from it. The same module can serve the component's stories, so a state is written once.

```tsx
export const STATES = {
  "list.rest": { tasks, selected: 2 },
  "list.removed": { tasks, removed: { at: 2, notice: "Removed · Undo" } },
};

export const frames = Object.entries(STATES).map(([name, state]) => (
  <MotionScene.Frame key={name} name={name}>
    <TaskList {...state} />
  </MotionScene.Frame>
));
```

## Development

```bash
bun run check
bun run test
bun run storybook
```

The stories play over a small task list that stands for an application's components; it lives in `src/testing` and is not published.

## License

MIT
