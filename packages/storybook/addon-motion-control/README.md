# @canonical/storybook-addon-motion-control

A Storybook addon for the scenes of [`@canonical/motion-control`](../../runtime/motion-control) played with [`@canonical/react-motion-control`](../../react/motion-control). Stories need nothing of their own: every scene a story shows is reached by the addon.

With the addon on, the Motion panel is a scene's only player. In the canvas a scene shows its screen alone: its title, its caption, its controls and its menu are all left out of the frame, and the panel names the scene and reads its caption instead.

- **Motion panel**: the scene's title, to the start, back by keyframe, play or pause, forward by keyframe and to the end, the speed, looping, the time, the caption of the step in view (the frame by its code and its name, the interaction while it happens, the chapter or the count of steps, and the caption's words, as the scene's own figure words them; a clip says what it is about), a bar to scrub to any moment, and the steps of the scene, each frame by its name and each interaction by what it is, to go to; a step that waits for the reader is marked, and the caption says it is their turn. A story with several scenes offers a choice of them, two uses of one cast apart; every scene of the story is listed at once, wherever it stands on the page. **GIF** and **Video** record the scene as the frame shows it, its screen with the symbols of its interactions, with a **Cancel** while they run; a video needs a browser with a video encoder, as Chrome and Edge have. With focus in the panel (click its body, or on the bar or a step), Space plays or pauses, the left and right arrows step by keyframe, Home and End go to the ends, and L turns looping on or off; in its toolbar the arrows move between the controls, and a key with Alt, Ctrl or Cmd is left to Storybook. One recording runs in a story at a time; a panel opened while it runs is told how far it is, and when it ends, focus on its Cancel goes back to the button that started it.
- **Motion lint panel**: the check the `motion-control check` command runs, each cast against the frames its own figure puts on the page. Its title counts the errors and warnings.
- **Toolbar**: one setting, which reads **Motion:** before its value so it is not taken for another control: whether every motion-control scene of the story plays as cuts, as a reader who asked for reduced motion sees it. **System** leaves it to the reader's system and each scene, **Reduced** plays every scene as cuts and **Full** plays every movement; set, it wins over a scene's own `reducedMotion` prop. It affects the scenes only, not the CSS `prefers-reduced-motion` of the rest of the story.

## Installation

```bash
bun add -D @canonical/storybook-addon-motion-control
```

`@canonical/react-motion-control` and `@canonical/motion-control` (from one release, so they share one copy of the core), `react` and `react-dom` (19) and `storybook` are peer dependencies. The addon reaches scenes through `MotionProvider`, which `@canonical/react-motion-control` has from 0.51.0: with an older one, stories are left as they are and the Motion panel says that it needs 0.51.0 or later.

## Setup

Register the addon in `.storybook/main.ts`:

```typescript
const config: StorybookConfig = {
  addons: ["@canonical/storybook-addon-motion-control"],
};
```

With `@canonical/storybook-config`, pass it through `extraAddons`, resolved to its directory:

```typescript
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createConfig } from "@canonical/storybook-config";

const getAddonPath = (value: string): string =>
  dirname(fileURLToPath(import.meta.resolve(`${value}/manager`)));

export default createConfig("react", {
  extraAddons: [getAddonPath("@canonical/storybook-addon-motion-control")],
});
```

Registering the addon is all a Storybook needs: its preview annotations wrap every story and start the addon's global at its default.

Where addon annotations are not loaded for you, as in portable stories and in a Vitest setup file, import the `/preview` entry and hand it to `setProjectAnnotations` beside the project's own:

```typescript
import * as motionControl from "@canonical/storybook-addon-motion-control/preview";
import { setProjectAnnotations } from "@storybook/react-vite";
import * as projectAnnotations from "./preview";

setProjectAnnotations([motionControl, projectAnnotations]);
```

## Per story

The package's root exports types only: `MotionControlGlobals` and `MotionControlParameters`, for what a story sets. Each takes other addons' keys beside its own, as Storybook's `Globals` and `Parameters` do, so one literal can hold them all:

```typescript
export const Centred: Story = {
  parameters: {
    motionControl: { disable: true },
    layout: "centered",
  } satisfies MotionControlParameters,
};
```

The toolbar's setting is one global, `motionControl`, an object with `reducedMotion`: `"user"` (System, the default), `"always"` (Reduced) or `"never"` (Full). A story that sets it shows its scenes that way, and the toolbar's control is locked:

```typescript
export const ReducedMotion: Story = {
  globals: { motionControl: { reducedMotion: "always" } },
};
```

A link can carry it too, as `&globals=motionControl.reducedMotion:always`. A value the addon does not have reads as System. The addon does not make a snapshot of a scene repeatable: a scene plays on the page's clock, so a visual test of a story with a playing scene catches a different moment each time, whatever the global says. A story that is snapshotted keeps its scenes still, with `autoPlay: false`.

The parameter is under the same key. `disable` switches the addon off for a story, a component or a whole Storybook: its panels and its toolbar control are gone, and its scenes are left alone.

```typescript
export const Off: Story = {
  parameters: { motionControl: { disable: true } },
};
```

Docs pages are always left alone. While a scene records, the toolbar's control is locked, so the recording shows one way throughout.

## How it reaches a scene

The addon's preview decorator wraps the story in `MotionProvider` from `@canonical/react-motion-control`, with `force` on, so what it sets wins over each scene's own props, and over a `MotionProvider force` the story puts inside it: the outermost forcing provider wins. It forces three things: `reducedMotion`, when the toolbar sets it; `lazy` off, so every scene of the story is laid out, listed in the panel and checked by the lint panel at once, also below the fold of the canvas; and `show` with the title, the caption and the controls all hidden, so the frame holds the screen alone. The provider calls its `onMotion` with an id for each use of a scene, the scene and what `useMotion` gives for it, again as the scene moves, and with `null` once the scene is gone; the addon keeps the scenes by id and moves them as the panel asks with `play`, `pause`, `seek`, `stepKeyframe`, `cycleSpeed` and `setLoop`. A story wrapped twice is joined to the manager once.

A scene still plays only while it can be seen. Turning `lazy` off also stops a scene watching the viewport for itself, so the addon watches for all of them, with one `IntersectionObserver` over the screens it holds: a playing scene whose screen leaves the viewport is paused, and goes on when it comes back, unless the reader has played, paused, stepped, scrubbed or recorded it from the panel meanwhile: what the reader does to a scene from the panel is theirs, so a scene they play out of view plays there, and one they moved stays where they put it. A scene that starts by itself out of view, at first or because the story later tells it to, waits the same way, so one that plays once has not ended before the reader reaches it, and a story with many scenes costs what the scenes in view cost.

The panel reads a scene's caption from the same description of the moment the scene's figure draws (`describeMoment` of `@canonical/motion-control`), worked out in the manager from the scene's timeline and its position, so the preview sends no more for it than each frame's short code and whether the scene plays as cuts.

The preview tells the manager only while a panel listens. Storybook draws every panel at once and tells each it is active, so a panel listens only while it is the one picked and the panel area is open, as `getIsPanelShown()` measures it (closing it by its button, Alt+A or full screen leaves it no size; on a narrow screen the panels are in a drawer that is drawn only while open): it says so then and every two seconds, and that it stops when it is no longer in view; the preview stops on its own after five seconds without word. It tells what scenes there are when one comes, goes or is laid out again, and in between only small ticks of the scenes that moved, gathered every 50 ms. The React package knows nothing of Storybook: the addon depends on it, never the reverse.

The manager's files import the panels and the toolbar from their own folders, so the manager's bundle holds no preview code, and compile their JSX to `React.createElement` of the React the manager provides; a test compiles the package with its own build configuration and bundles the compiled manager entry as Storybook does, to keep it so.

## Development

```bash
bun run build      # the addon, to dist/
bun run storybook  # this package's own Storybook, which loads the built addon
bun run test
```

## License

LGPL-3.0
