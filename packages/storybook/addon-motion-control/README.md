# @canonical/storybook-addon-motion-control

A Storybook addon for the scenes of [`@canonical/motion-control`](../../runtime/motion-control) played with [`@canonical/react-motion-control`](../../react/motion-control). Stories need nothing of their own: every scene a story shows is reached by the addon.

- **Motion panel**: to the start, back by keyframe, play or pause, forward by keyframe and to the end, the speed, looping, the time, a bar to scrub to any moment, and the steps of the scene, each frame by its name and each interaction by what it is, to go to; a step that waits for the reader is marked. A story with several scenes offers a choice of them, two uses of one cast apart. **GIF** and **Video** record the scene as its figure shows it, with a **Cancel** while they run; a video needs a browser with a video encoder, as Chrome and Edge have. With focus in the panel, Space plays or pauses, the left and right arrows step by keyframe, Home and End go to the ends, and L turns looping on or off.
- **Motion lint panel**: the check the `motion-control check` command runs, each cast against the frames its own figure puts on the page. Its title counts the errors and warnings.
- **Toolbar**: whether every motion-control scene plays as cuts, as a reader who asked for reduced motion sees it, and whether every scene works only near the viewport. It affects the scenes only, not the CSS `prefers-reduced-motion` of the rest of the story. At their defaults, each scene and the reader's system decide; set, the toolbar wins over a scene's own `reducedMotion` or `lazy` prop.

## Installation

```bash
bun add -D @canonical/storybook-addon-motion-control
```

`@canonical/react-motion-control` (0.51.0 or later, the first with `MotionProvider`), `react` and `react-dom` (19) and `storybook` are peer dependencies.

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

Its preview wraps every story in `withMotionControl`. A Storybook that does not load the addon's preview annotations adds the decorator itself:

```typescript
import { withMotionControl } from "@canonical/storybook-addon-motion-control";

export default { decorators: [withMotionControl] };
```

## Per story

The toolbar's settings are one global, `motionControl`, with `reducedMotion` (`"user"`, `"always"` or `"never"`) and `lazy` (`"scene"`, `"near"` or `"everywhere"`). A story that sets it shows its scenes that way, and the toolbar is locked for it:

```typescript
export const ReducedMotion: Story = {
  globals: { motionControl: { reducedMotion: "always", lazy: "everywhere" } },
};
```

Chromatic takes the same global in its modes, to snapshot a story both ways:

```typescript
parameters: {
  chromatic: {
    modes: {
      full: { motionControl: { reducedMotion: "never", lazy: "everywhere" } },
      reduced: { motionControl: { reducedMotion: "always", lazy: "everywhere" } },
    },
  },
},
```

`parameters: { motionControl: { disable: true } }` switches the addon off for a story: its panels are hidden and its scenes are left alone. Docs pages are always left alone.

## How it reaches a scene

`withMotionControl` wraps the story in `MotionProvider` from `@canonical/react-motion-control`, with `force` on so the toolbar's settings win over each scene's own props. The provider calls its `onMotion` with an id for each use of a scene, the scene and what `useMotion` gives for it, again as the scene moves, and with `null` once the scene is gone; the addon keeps the scenes by id and moves them as the panel asks with `play`, `pause`, `seek`, `stepKeyframe`, `cycleSpeed` and `setLoop`.

The preview tells the manager only while a panel listens. A shown panel says so when it opens and every two seconds, and that it stops when it closes; the preview stops on its own after five seconds without word. It tells what scenes there are when one comes, goes or is laid out again, and in between only small ticks of the scenes that moved, gathered every 50 ms. The React package knows nothing of Storybook: the addon depends on it, never the reverse.

The manager's files import the panels and the toolbar from their own folders, so the manager's bundle holds no preview code, and compile their JSX to `React.createElement` of the React the manager provides; a test bundles the manager entry as Storybook does to keep it so.

## Development

```bash
bun run build      # the addon, to dist/
bun run storybook  # this package's own Storybook, which loads the built addon
bun run test
```

## License

LGPL-3.0
