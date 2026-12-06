---
name: design-motion-frames
description: Turn a set of drawn interface frames into short looping clips that show the interactions between them, with @canonical/motion-control; also runs as a guided tutorial on a worked example
---

# Design Motion Frames

Show how an interface is used, not only how it looks. Take frames that are already drawn as HTML, and write casts: short lists that say which frame to show and which interaction leads to the next. The result is a page of clips a designer or a contributor can play, step through and scrub, and that sits in the specification next to the frames it uses.

**A clip never redraws anything.** It plays the catalogue's own frames. When a frame changes, every clip that uses it changes with it. If a clip needs a state that is not drawn, the frame is missing: ask for it, do not fake it in the cast.

## Working mode: assistant to a design authority

Most of the time this skill runs with an operator who owns the design. They are the authority. You are the assistant whose job is to make them successful:

- Say which step comes next and why.
- Do the legwork yourself: read the frames, write the casts, run the checks, look at the result.
- Bring each decision as a recommendation plus a question. Which interactions deserve a clip, and what a clip must prove, is in no file.

Decision gates — pause at each and resolve it WITH the operator:

1. Which interactions get a scene, and which end-to-end stories get a clip.
2. Any frame a story needs that is not drawn.
3. What a clip is bound to in the product's own model (a journey, a situation, a requirement).
4. Where the page of clips is published, and who can open it.

## When to Use

- Frames exist as HTML and reviewers cannot tell from them how one state leads to another
- A gesture, a scroll behaviour or a keyboard path needs to be reviewed in motion
- A specification needs an end-to-end story a newcomer can watch in half a minute

## When NOT to Use

- No frames are drawn yet — draw them first; this skill animates, it does not design
- The question is how an element moves between two states (easing, a true transition) — motion cuts from frame to frame and moves only the element that is touched
- A marketing video is wanted — a clip is a specification, and looks like one

## Opening move: ask, or offer the tutorial

Unless the first message already names the work, ask:

> Which frames should I work from, and which interaction is hardest to judge from still
> frames today? Something like "the Frames page of the board, and what happens when you
> slide a row away".

Offer the tutorial in the same breath:

> Or I can run it as a tutorial on a worked example: a list with a heading that stays in
> place, a row that slides away, and a line to type in.

## The vocabulary

A **frame** is one drawn state of a screen. A **scene** is two to ten seconds: a few frames and the interactions between them, proving one thing. A **clip** is twenty to thirty seconds: one end-to-end story, cut into named **chapters**. A **cast** is the JSON that describes a scene or a clip.

Each kind of interaction has one symbol, the same in every clip:

| `do` | Symbol | Use it for |
|---|---|---|
| `tap` | a ring, down and up | a finger pressing something |
| `hold` | a ring whose edge fills | a long press |
| `slide` | a ring moving sideways with a trail | a swipe on a row; `to` start or end, `depth` short or deep |
| `drag` | a ring moving up or down with a trail | scrolling by touch; `dy` in pixels |
| `move` | the mouse pointer | bringing the pointer somewhere |
| `click` | the pointer and a ring at its tip | a mouse press |
| `wheel` | the pointer and a wheel that turns | scrolling with a mouse; `dy` |
| `key` | a keycap with the key's name | one key; `k` |
| `type` | letters arriving in the line | typing; `text`, or `"type": true` on a frame |
| `wait` | nothing | a pause that is not a frame's hold |

Never invent a symbol, and never use a touch symbol on a wide screen with a mouse or the reverse. If an interaction has no symbol, raise it with the operator.

## Step 1 — Make the frames name themselves

Each frame is an element whose content is the frame's HTML:

```html
<div data-frame="board.1" data-code="C1" data-state="rest" data-device="phone">…</div>
```

`data-frame` is the name casts use. `data-code` is an optional short name to say aloud. A frame flagged as not part of the first version carries the class `later`. If the frames are not marked this way, ask whoever owns them to add the attributes; do not match frames by their order or their captions, which change.

## Step 2 — Write the profile

The profile tells motion what it cannot guess about these frames. Fill in only what differs from the default:

```js
const profile = {
  shells: { phone: '<div class="phone"><div class="screen mo-screen"></div></div>' },
  settle(screen) { /* anchor the input to the foot of a screen of fixed height */ },
  line: ".input .field",                        // where typed words go
  readLine: (line) => line.textContent,
  writeLine: (line, text) => { line.textContent = text; },
  slideTarget: (el) => el.closest(".row") ?? el, // what a slide carries with it
  scroll: { touch: ".list", wheel: ".list" },   // what rolls
  stick: (list) => { const head = list.querySelector(".heading"); return head ? { box: list, head } : undefined; },
  onScroll(screen) { /* show what the design shows once content has rolled */ },
};
```

Get `stick` and `onScroll` right before writing any scroll scene. A scroll that moves a heading the design keeps in place, or shows a rule late, teaches reviewers the wrong behaviour, and they will report it as a bug in the design.

## Step 3 — Write the casts

One scene proves one thing. Write it as a reader would watch it:

```json
{
  "id": "remove",
  "title": "Sliding a row away",
  "device": "phone",
  "steps": [
    { "frame": "board.1", "hold": 1000, "say": "Row 4 is in the band." },
    { "do": "slide", "on": ".row.focus", "to": "end", "depth": "deep", "say": "A slide all the way to the end." },
    { "frame": "board.removed", "hold": 2200, "say": "Removed. The band says what went, with the way back." }
  ]
}
```

Rules that keep a cast honest:

1. **Start on a frame.** The first step always shows one.
2. **Every interaction is followed by the frame that shows its result.** An interaction with nothing after it proves nothing.
3. **Aim every interaction.** Give `on`, a selector inside the frame in view, and `at` when the middle of the element is the wrong place.
4. **Hold a frame long enough to read it**: about a second for a familiar state, two or more for a new one with text.
5. **Caption each beat** with `say`: one short sentence, in the product's own words, about what is on screen. Not what the code does.
6. **Do not paper over a gap.** If two frames in a row do not follow from each other, say so in the caption ("Later, reading.") and tell the operator which frame is missing.
7. **Draw a movement the player cannot show as in-between frames**, each with `"cut": "none"` after the first, so the screen does not dip at every one.

A clip adds `"clip": true`, a `chapter` name on each step that opens a part, and `about`:

```json
{ "id": "found", "title": "A sentence found, opened, asked about", "clip": true,
  "about": { "kind": "situation", "name": "seen" }, "steps": [ … ] }
```

`about.kind` is free: use the word the product's own model uses.

## Step 4 — Check, then look

```bash
motion-control check casts.json --frames frames.json
```

This fails on what cannot be played (a frame that does not exist, a malformed step) and warns on what a reviewer would question (an interaction with no result, a scene far from its length). It cannot see whether a selector matches: that needs the frames. In the browser:

```js
const mounted = mountScenes({ scenes, into, profile });
mounted.audit();            // every target that matches nothing, as sentences
mounted.pose("remove", 1, 0.6); // show step 2 of "remove" at 60% of its duration
```

**Verify with `pose`, never by waiting.** A headless browser does not advance the clock reliably, so a screenshot taken "after two seconds" proves nothing. Pose the exact step and fraction, then take the screenshot. For every scene, look at one moment in the middle of each interaction and at each frame settled. Do this in the light and the dark theme.

## Step 5 — Publish

Put the page where the frames are published, with the legend of symbols at the top. For one clip alone, link `#<scene id>`, or build a self-contained file with the global script (`@canonical/motion-control/global`) and `solo`. Say who can open it.

## What to hand back

- The casts, the profile and the page.
- The output of `motion-control check` and of `audit()`, both clean, or each remaining line explained.
- The list of frames a story needed that are not drawn.
- What you looked at, in which theme, and what you did not.

## Common mistakes

- Matching frames by position in the page. Use `data-frame`.
- A clip that hides a missing frame behind a quick cut.
- Captions that describe the mechanism ("the row translates") instead of what the reader sees ("the row slides away").
- A scene that tries to prove three things. Split it.
- Trusting a build that ran. Look at the posed moments.
- Drawing a hovered or focused state by hand in a frame that a step then reaches. The player marks what a step hovers, presses and focuses (`data-mo-hover`, `data-mo-active`, `data-mo-focus`) and mirrors the page's own `:hover`, `:active` and `:focus` rules onto the marks. Draw a state into a frame, with the mark in its markup, only when the frame starts in that state.
- A row styled on hover that is not the step's target. Aim the `move` or the `click` at the element the rule is written for, or at something inside it.

## Worked example

A list of rows under a heading, with a line to type in. Three frames: `list.rest`, `list.scrolled` (the heading in place, a rule under it), `list.removed`.

1. *Frames*: each `.screen` gets `data-frame`.
2. *Profile*: `.list` rolls; `.heading` stays; a slide carries `.row`; the line is `.field`.
3. *Casts*: `scroll` (rest, `drag`, scrolled) and `remove` (rest, deep `slide` to the end, removed).
4. *Check*: `motion-control check` is clean. `audit()` reports `.row.focus matches nothing in list.scrolled`: the scroll scene aimed a tap at a row the scrolled frame no longer marks. The cast was wrong; fix the selector.
5. *Look*: `pose("scroll", 1, 0.5)` shows the heading still in place with rows passing under it. That is the behaviour the design intends, and now a reviewer can see it.
