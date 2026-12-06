# @canonical/storybook-addon-motion-control

A Storybook addon for the scenes of [`@canonical/motion-control`](../../runtime/motion-control) played with [`@canonical/react-motion-control`](../../react/motion-control). Stories need nothing of their own: every scene a story shows is reached by the addon.

- **Motion panel**: back, play or pause and forward by keyframe, the speed, the time, a bar to scrub to any moment, and the steps of the scene, each frame by its name and each interaction by what it is, to go to. A story with several scenes offers a choice of them. **Record a GIF** and **Record a video** save the scene as its figure shows it; a video needs a browser with a video encoder, as Chrome and Edge have.
- **Motion lint panel**: the check the `motion-control check` command runs, over the casts of the story's scenes and the frames the story puts on the page.
- **Toolbar**: whether every scene plays as cuts, as a reader who asked for reduced motion sees it, and whether every scene works only near the viewport. At their defaults, each scene and the reader's system decide; a scene's own `reducedMotion` or `lazy` prop wins over the toolbar.

## Installation

```bash
bun add -D @canonical/storybook-addon-motion-control
```

`@canonical/react-motion-control`, `react`, `react-dom` and `storybook` are peer dependencies.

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

## How it reaches a scene

`withMotionControl` wraps the story in `MotionProvider` from `@canonical/react-motion-control`. The provider hands every scene below it the toolbar's `reducedMotion` and `lazy`, and calls its `onMotion` with each scene as it plays; the addon tells the manager where each scene is, and moves the scene as the panel asks with `play`, `pause`, `seek`, `stepKeyframe` and `cycleSpeed`. The React package knows nothing of Storybook: the addon depends on it, never the reverse.

## Development

```bash
bun run build      # the addon, to dist/
bun run storybook  # this package's own Storybook, which loads the built addon
bun run test
```

## License

LGPL-3.0
