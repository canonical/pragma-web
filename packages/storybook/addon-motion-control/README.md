# @canonical/storybook-addon-motion-control

A Storybook addon for the scenes of [`@canonical/motion-control`](../../runtime/motion-control) played with [`@canonical/react-motion-control`](../../react/motion-control). Stories need nothing of their own: every scene a story shows is reached by the addon.

With the addon on, the Motion panel is a scene's only player. In the canvas a scene shows its screen alone: its title, its caption, its controls and its menu are all left out of the frame, and the panel names the scene and reads its caption instead.

- **Motion panel**: the scene's title, to the start, back by keyframe, play or pause, forward by keyframe and to the end, the speed, looping, the time, the caption of the step in view (the frame by its code and its name, the interaction while it happens, the chapter or the count of steps, and the caption's words, as the scene's own figure words them; a clip says what it is about), a bar to scrub to any moment, and the steps of the scene, each frame by its name and each interaction by what it is, to go to; a step that waits for the reader is marked, and the caption says it is their turn. A story with several scenes offers a choice of them, two uses of one cast apart; every scene of the story is listed at once, wherever it stands on the page. **GIF** and **Video** record the scene as the frame shows it, its screen with the symbols of its interactions, with a **Cancel** while they run; a video needs a browser with a video encoder, as Chrome and Edge have. With focus in the panel (click its body, or on the bar or a step), Space plays or pauses, the left and right arrows step by keyframe, Home and End go to the ends, and L turns looping on or off; in its toolbar the arrows move between the controls, and a key with Alt, Ctrl or Cmd is left to Storybook. One recording runs in a story at a time; a panel opened while it runs is told how far it is, and when it ends, focus on its Cancel goes back to the button that started it.
- **Motion lint panel**: the check the `motion-control check` command runs, each cast against the frames its own figure puts on the page. Its title counts the errors and warnings.
- **Poses**: a story is held at one moment of its scenes, its start, its end or a frame by name, so a snapshot of it is the same picture every time; under Chromatic every story is, at its end unless it says otherwise. See [Snapshots and Chromatic](#snapshots-and-chromatic).
- **Toolbar**: one setting, which reads **Motion:** before its value so it is not taken for another control: whether every motion-control scene of the story plays as cuts, as a reader who asked for reduced motion sees it. **System** leaves it to the reader's system and each scene, **Reduced** plays every scene as cuts and **Full** plays every movement; set, it wins over a scene's own `reducedMotion` prop. It affects the scenes only, not the CSS `prefers-reduced-motion` of the rest of the story.

## Installation

```bash
bun add -D @canonical/storybook-addon-motion-control
```

`@canonical/react-motion-control` and `@canonical/motion-control` (from one release, so they share one copy of the core), `react` and `react-dom` (19) and `storybook` are peer dependencies. The addon reaches scenes through `MotionProvider`, which `@canonical/react-motion-control` has from 0.51.0: with an older one, stories are left as they are, so no scene is posed, and the Motion panel says that it needs 0.51.0 or later.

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

The addon's global is `motionControl`, an object. The toolbar's setting is its `reducedMotion`: `"user"` (System, the default), `"always"` (Reduced) or `"never"` (Full). A story that sets it shows its scenes that way, and the toolbar's control is locked:

```typescript
export const ReducedMotion: Story = {
  globals: { motionControl: { reducedMotion: "always" } },
};
```

A link can carry it too, as `&globals=motionControl.reducedMotion:always`. A value the addon does not have reads as System. The same global holds a story's `pose`, the one moment its scenes are held at for a snapshot: see [Snapshots and Chromatic](#snapshots-and-chromatic).

The parameter is under the same key. `disable` switches the addon off for a story, a component or a whole Storybook: its panels and its toolbar control are gone, and its scenes are left alone.

```typescript
export const Off: Story = {
  parameters: { motionControl: { disable: true } },
};
```

Docs pages are always left alone. While a scene records, the toolbar's control is locked, so the recording shows one way throughout.

## Snapshots and Chromatic

A scene plays on the page's clock, so a snapshot of a playing scene catches a different moment each time. The addon holds a story's scenes at one fixed moment instead, its **pose**, and a posed story is the same picture every time it is shown.

**Under Chromatic, every story is posed.** A story that sets no pose is held at `end` while Chromatic takes its snapshot, so stories with scenes need nothing to be snapshotted, and none has to be left out. The addon knows Chromatic as Chromatic's own `isChromatic()` does: its browser names itself Chromatic, or the page's address says `chromatic=true`.

**A story pins a pose** with the `pose` key of the addon's global. It then holds wherever the story is shown: in Storybook, under Chromatic, in portable stories and in a Vitest test.

```typescript
export const Reply: Story = {
  globals: { motionControl: { pose: "reply" } },
};
```

A pose is one of three things, never a time and never the middle of an interaction:

| Pose | The moment |
| --- | --- |
| `"start"` | The scene's first frame, settled. |
| `"end"` | The scene's last moment: the end of its last step, with what its last interactions typed, rolled or carried left as they left it. |
| a frame's name | That frame, settled, as the scene's steps call it (`frame: "reply"`). A frame the scene shows more than once is its first showing by its name and its second by `"reply#2"`, and so on. `"reply#1"` is the name alone, so a frame that happens to be called `start` or `end` is `"start#1"` or `"end#1"`. |

A frame is **settled** at the end of its own step: it has come in to full strength, the words it types (`type: true`) have all arrived, and the interaction that follows it has not begun. No symbol of an interaction shows over a posed scene, neither a tap's ring, a trail nor the pointer, and what the scene's earlier steps left hovered, focused or visited stays so.

In Storybook, a story that pins a pose opens paused at it, so what the reader sees is what Chromatic snapshots. The Motion panel shows that moment, and Play goes on from there; once the reader plays, pauses, steps, scrubs or records a scene, that scene is posed no longer and shows its symbols again. A story without a pose plays as before. The pose has no control in the toolbar: it is a story's to set.

**One story, several snapshots**: each Chromatic mode sets the global to another pose.

```typescript
export const Answering: Story = {
  parameters: {
    chromatic: {
      modes: {
        start: { motionControl: { pose: "start" } },
        reply: { motionControl: { pose: "reply" } },
        end: { motionControl: { pose: "end" } },
      },
    },
  },
};
```

A link carries a pose too, as `&globals=motionControl.pose:reply`. Storybook keeps a value it reads from a link only if it is made of letters, digits, spaces, underscores and hyphens, so a name with a dot in it, or a `#2`, does not arrive that way and the story is shown as if it set none. Set such a pose in the story's `globals`, which take any name; and where a mode is to name a frame, give the frame a name of those characters.

**A pose a scene has not got fails the story.** If the pose names a frame that one of the story's scenes does not show, the story throws in the canvas, with an error that names the scene, the pose and the poses the scene has, so Chromatic and a test report a failure and never a snapshot of another moment. The Motion lint panel reports the same error, also when it is opened after the story has failed. In a story with several scenes, a named frame must be one every scene shows; `start` and `end` always work.

**Waiting for the pose.** Once a scene is drawn at its pose, its figure carries `data-motion-posed` with the pose as its value, and from just before, the class `motion-posed`. The pose is drawn before the page is first painted, right after the story is rendered, so a `play` function or a test waits for the attribute and then looks:

```typescript
export const Reply: Story = {
  globals: { motionControl: { pose: "reply" } },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelector("figure")).toHaveAttribute(
        "data-motion-posed",
        "reply",
      ),
    );
  },
};
```

**What makes it the same picture.** A posed scene never starts its clock: it is put at its moment once, the way a recording puts each of its moments on the page, with no timer and no wait. Under `motion-posed`, no transition runs inside the figure, an animation stands at its end, a caret does not blink, the symbols are hidden and the frame in view is at full strength, so the picture is the same for full and for reduced motion. A scene below the fold of the canvas is drawn at its pose like any other, and coming into view does not move it.

**What a Storybook that uses the addon does**: nothing, for stories with scenes to be snapshotted at their end; `globals` or `chromatic.modes` for another moment. The addon leaves two kinds of story alone, where a scene therefore still plays: a docs page, and a story with `motionControl: { disable: true }`. Leave such a story out of Chromatic, with `chromatic: { disableSnapshot: true }`, or keep its scene still with `autoPlay={false}`. What a frame holds beside the scene's own doing, such as an image that loads late or a clock of the application's own, is the story's to keep still, as in any snapshot.

## How it reaches a scene

The addon's preview decorator wraps the story in `MotionProvider` from `@canonical/react-motion-control`, with `force` on, so what it sets wins over each scene's own props, and over a `MotionProvider force` the story puts inside it: the outermost forcing provider wins. It forces three things: `reducedMotion`, when the toolbar sets it; `lazy` off, so every scene of the story is laid out, listed in the panel and checked by the lint panel at once, also below the fold of the canvas; and `show` with the title, the caption and the controls all hidden, so the frame holds the screen alone. For a story with a pose it forces a fourth, `autoPlay` off, so no scene starts its clock by itself. The provider calls its `onMotion` with an id for each use of a scene, the scene and what `useMotion` gives for it, again as the scene moves, and with `null` once the scene is gone; the addon keeps the scenes by id and moves them as the panel asks with `play`, `pause`, `seek`, `stepKeyframe`, `cycleSpeed` and `setLoop`. A story wrapped twice is joined to the manager once.

A scene still plays only while it can be seen. Turning `lazy` off also stops a scene watching the viewport for itself, so the addon watches for all of them, with one `IntersectionObserver` over the screens it holds: a playing scene whose screen leaves the viewport is paused, and goes on when it comes back, unless the reader has played, paused, stepped, scrubbed or recorded it from the panel meanwhile: what the reader does to a scene from the panel is theirs, so a scene they play out of view plays there, and one they moved stays where they put it. A scene that starts by itself out of view, at first or because the story later tells it to, waits the same way, so one that plays once has not ended before the reader reaches it, and a story with many scenes costs what the scenes in view cost.

A scene of a posed story is drawn at its pose as soon as the provider says it is laid out: the addon works out the moment from the scene's timeline and shows it with the scene's own `seek`, flushed at once as a recording's moments are, in a microtask that runs before the page is painted. Every scene laid out together is drawn together, and if one of them has not got the frame, none is drawn and the story throws. A scene that is laid out again goes back to its pose, unless the reader has taken it over.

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
