# @canonical/storybook-addon-motion-control

A Storybook addon for the scenes of [`@canonical/motion-control`](../../runtime/motion-control) played with [`@canonical/react-motion-control`](../../react/motion-control). Stories need nothing of their own: every scene a story shows is reached by the addon.

- **Motion panel**: to the start, back by keyframe, play or pause, forward by keyframe and to the end, the speed, looping, the time, a bar to scrub to any moment, and the steps of the scene, each frame by its name and each interaction by what it is, to go to; a step that waits for the reader is marked. A story with several scenes offers a choice of them, two uses of one cast apart. **GIF** and **Video** record the scene as its figure shows it, with a **Cancel** while they run; a video needs a browser with a video encoder, as Chrome and Edge have. With focus in the panel (click its body, or on the bar or a step), Space plays or pauses, the left and right arrows step by keyframe, Home and End go to the ends, and L turns looping on or off; in its toolbar the arrows move between the controls, and a key with Alt, Ctrl or Cmd is left to Storybook. One recording runs in a story at a time; a panel opened while it runs is told how far it is, and when it ends, focus on its Cancel goes back to the button that started it.
- **Motion lint panel**: the check the `motion-control check` command runs, each cast against the frames its own figure puts on the page. Its title counts the errors and warnings.
- **Toolbar**: whether every motion-control scene plays as cuts, as a reader who asked for reduced motion sees it, and whether every scene works only near the viewport. It affects the scenes only, not the CSS `prefers-reduced-motion` of the rest of the story. At their defaults, each scene and the reader's system decide; set, the toolbar wins over a scene's own `reducedMotion` or `lazy` prop. **Player in the frame** shows each scene's own controls and menu in the frame as well: off by default, so the Motion panel is a scene's one player and the frame shows what a slide or a recording shows, the screen with its title and caption.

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

Its preview wraps every story in `withMotionControl` and starts the toolbar's three globals at their defaults. A Storybook that does not load the addon's preview annotations adds them itself, since Storybook refuses to set a global it was not given at the start:

```typescript
import {
  KEY_FRAME_PLAYER,
  KEY_LAZY,
  KEY_REDUCED_MOTION,
  withMotionControl,
} from "@canonical/storybook-addon-motion-control";

export default {
  decorators: [withMotionControl],
  initialGlobals: {
    [KEY_REDUCED_MOTION]: "user",
    [KEY_LAZY]: "scene",
    [KEY_FRAME_PLAYER]: "hidden",
  },
};
```

A story wrapped twice, by the addon's preview and by its own decorators, is joined to the manager once: a `withMotionControl` inside another does nothing of its own.

## Per story

The toolbar's settings are three globals: `motionReducedMotion` (`"user"`, `"always"` or `"never"`), `motionLazy` (`"scene"`, `"near"` or `"everywhere"`) and `motionFramePlayer` (`"hidden"` or `"shown"`), named by `KEY_REDUCED_MOTION`, `KEY_LAZY` and `KEY_FRAME_PLAYER`. A story that sets one shows its scenes that way, and that control of the toolbar is locked; the others stay the reader's:

```typescript
export const ReducedMotion: Story = {
  globals: { motionReducedMotion: "always" },
};
```

Chromatic takes the same globals in its modes, to snapshot a story both ways:

```typescript
parameters: {
  chromatic: {
    modes: {
      full: { motionReducedMotion: "never", motionLazy: "everywhere" },
      reduced: { motionReducedMotion: "always", motionLazy: "everywhere" },
    },
  },
},
```

`parameters: { motionControl: { disable: true } }` (`PARAM_KEY`) switches the addon off for a story: its panels and its toolbar controls are gone and its scenes are left alone. Docs pages are always left alone. While a scene records, every toolbar control is locked, so the recording shows one way throughout.

## How it reaches a scene

`withMotionControl` wraps the story in `MotionProvider` from `@canonical/react-motion-control`, with `force` on so the toolbar's settings win over each scene's own props (its player in the frame is hidden with `show`, as `MotionSlide` hides it, on top of what the scene hides itself), and over a `MotionProvider force` the story puts inside it: the outermost forcing provider wins. The provider calls its `onMotion` with an id for each use of a scene, the scene and what `useMotion` gives for it, again as the scene moves, and with `null` once the scene is gone; the addon keeps the scenes by id and moves them as the panel asks with `play`, `pause`, `seek`, `stepKeyframe`, `cycleSpeed` and `setLoop`.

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
