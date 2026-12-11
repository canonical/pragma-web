import type {
  Command,
  Lint,
  Recording,
  SceneReport,
  SceneTick,
} from "../types.js";

/** The arguments of `useScenes`: the listener's name, then whether it listens now and whether it wants ticks. */
export type UseScenesProps = [
  listener: string,
  options?: {
    /** Whether to listen now, as while a panel is shown. On when left out. */
    active?: boolean;
    /** Whether to hear where the scenes are as they play, or only what scenes there are. Off when left out. */
    ticks?: boolean;
  },
];

/** What `useScenes` gives back: what the preview last told, and a way to ask it to move a scene. */
export interface UseScenesResult {
  /** The scenes of the story in view. */
  reports: SceneReport[];
  /** Where each scene last was, by its id. */
  ticks: Record<string, SceneTick>;
  /** How far the last recording is, while one runs, or how it ended until the next command. */
  recording: Recording | undefined;
  /** Whether the preview cannot reach the story's scenes, its `@canonical/react-motion-control` being too old. */
  unsupported: boolean;
  /** Asks the preview to do something to a scene. */
  command: (command: Command) => void;
}

/** The arguments of `useLint`: the scenes of the story. */
export type UseLintProps = [reports: Pick<SceneReport, "scene" | "frames">[]];

/** What `useLint` gives back: what the check of the casts found. */
export type UseLintResult = Lint;

/** The arguments of `usePanelShown`: the id of the panel. */
export type UsePanelShownProps = [panel: string];

/** What `usePanelShown` gives back: whether the panel is the one in view. */
export type UsePanelShownResult = boolean;
