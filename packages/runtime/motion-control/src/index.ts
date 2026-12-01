/**
 * Short looping clips of interactions, played over a page's own HTML frames, with one symbol per kind of
 * interaction.
 *
 * A page draws its screens as HTML and names each with `data-frame`. A cast lists, in order, the frames to show
 * and the interactions that lead from one to the next. `mountScenes` plays casts on the page; `checkCasts`
 * checks them without a browser.
 *
 * This barrel is curated: a name is here because a consumer needs it, not because a domain has it. The page
 * side is `collectFrames`, `mountScenes` and `fitEmbeds`; the side that needs no browser is `checkCasts`,
 * `listFrameNames` and `formatReport`, which are also what the `motion` executable is made of.
 *
 * @module
 */
export type {
  About,
  Action,
  ActionStep,
  CheckResult,
  Frame,
  FrameMeta,
  FrameStep,
  Frames,
  KeysMode,
  Mounted,
  MountOptions,
  Outline,
  Player,
  Profile,
  ProfileOptions,
  Scene,
  Shown,
  Step,
  StepNotes,
  Stuck,
  TimeMode,
  TitlePlace,
  Words,
} from "./lib/index.js";
export {
  checkCasts,
  collectFrames,
  fitEmbeds,
  formatReport,
  listFrameNames,
  mountScenes,
} from "./lib/index.js";
