# Examples

The same four scenes of a small task list, set up four ways. The task list stands in for your own frames: prototypes written by hand, or real components rendered to HTML.

```bash
bun install
bun run build
bun run examples     # http://localhost:4173/examples/
```

| Example | Shows | Use it when |
|---|---|---|
| [`01-script-tag`](01-script-tag/index.html) | One stylesheet, one script, frames in the page | You have a static page and no build step |
| [`02-module`](02-module/index.html) | An import; the casts are checked before they play | You have an application with a bundler |
| [`03-iframe`](03-iframe/host.html) | One clip per iframe, each sized to its content | A document, wiki or review tool should embed a clip like a video |
| [`04-single-file`](04-single-file/build.mjs) | One HTML file with everything inlined | You need to send a clip, attach it, or publish it where only one file is allowed |

`shared/demo.js` holds what the four have in common: the frames, the profile and the casts. Read it first; it is the part you write for your own project.

## The parts you write

1. **Frames that name themselves.** `<div data-frame="list.rest" data-code="L1" data-device="phone">…</div>`.
2. **A profile**, for what motion cannot guess: the shell a frame is drawn in, what rolls on a scroll, what stays in place while it rolls, what a slide carries.
3. **Casts.** Which frame to show, which interaction leads to the next.

## In an iframe

A clip page works unchanged inside an iframe. Three things make it work well:

- **`solo`** shows one scene and nothing else. `embed.html#remove` takes the scene from the address; pass a fixed id where the address is not yours to set.
- **`embedded: true`** makes the page tell its parent how tall it is. On the host, `fitEmbeds()` gives each iframe that height, so nothing scrolls inside a frame. Without it, set a height on the iframe yourself.
- **Clips play only while in view**, and draw their frames only once they come near it. This also holds inside an iframe, so a page with twenty embedded clips runs only the ones on screen. For a reader who asks for reduced motion, a clip still plays, each step a cut to its end.

A sandboxed iframe needs `allow-scripts`. Nothing else is required: the player makes no requests, stores nothing, and opens nothing.

## Where only one file is allowed

Some places take a single HTML file and block outside requests: an attachment, an offline review, a published artifact. `04-single-file/build.mjs` inlines the styles, the player and the frames into one file.

A Claude Code artifact is one such place. Publish the single file as the artifact's page, and choose the scene with `solo` and a fixed id, as the build script does, since the address is not yours to set there.

## Testing your own clips

Do not wait for a clip to play and then take a screenshot: a headless browser does not advance the clock reliably. Show the moment you want, then look:

```js
mounted.pose("remove", 1, 0.6);  // step 2 of "remove", at 60% of its duration
mounted.audit();                  // every target that matches nothing
```
