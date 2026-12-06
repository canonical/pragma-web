import type { Scene } from "@canonical/motion-control/cast";
import { MotionScene } from "@canonical/react-motion-control";

/**
 * A small settings screen for stories and tests: one row with a switch. It stands for the application's own
 * components, which a scene plays over.
 */
const Settings = ({ on }: { on: boolean }) => (
  <div
    style={{
      minHeight: 240,
      padding: 16,
      font: "15px / 1.45 system-ui, sans-serif",
      color: "#111",
      background: "#fbfaf7",
    }}
  >
    <h3 style={{ margin: "0 0 12px" }}>Settings</h3>
    <div style={{ display: "flex", justifyContent: "space-between" }}>
      Notifications
      <button
        type="button"
        role="switch"
        aria-label="Notifications"
        aria-checked={on}
        className="demo-switch"
        style={{
          width: 44,
          height: 24,
          border: 0,
          borderRadius: 12,
          background: on ? "#0e8420" : "#ccc",
        }}
      />
    </div>
  </div>
);

/** The frames the scenes show, each the settings screen in one state. */
export const frames = [
  <MotionScene.Frame key="settings.off" name="settings.off" code="S1">
    <Settings on={false} />
  </MotionScene.Frame>,
  <MotionScene.Frame key="settings.on" name="settings.on" code="S2">
    <Settings on />
  </MotionScene.Frame>,
];

/** Turning notifications on: a frame, a tap, and the frame it leads to. */
export const TURN_ON: Scene = {
  id: "turn-on",
  title: "Turning notifications on",
  steps: [
    { frame: "settings.off", hold: 800, say: "Notifications are off." },
    { do: "tap", on: ".demo-switch", say: "A tap on the switch." },
    {
      frame: "settings.on",
      hold: 1200,
      chapter: "Done",
      say: "Notifications are on.",
    },
    { do: "wait", ms: 400 },
  ],
};

/** Turning notifications off again: the same frames the other way round. */
export const TURN_OFF: Scene = {
  id: "turn-off",
  title: "Turning notifications off",
  steps: [
    { frame: "settings.on", hold: 800 },
    { do: "tap", on: ".demo-switch" },
    { frame: "settings.off", hold: 1200 },
  ],
};

/** Turning notifications on, then off again: the scene comes back to its first frame, so it shows it twice. */
export const TURN_ON_AND_OFF: Scene = {
  id: "turn-on-and-off",
  title: "Turning notifications on, then off",
  steps: [
    { frame: "settings.off", hold: 800 },
    { do: "tap", on: ".demo-switch" },
    { frame: "settings.on", hold: 1200 },
    { do: "tap", on: ".demo-switch" },
    { frame: "settings.off", hold: 600 },
    { do: "wait", ms: 400 },
  ],
};

/** A scene whose cast names a frame the page does not have. */
export const BROKEN: Scene = {
  id: "broken",
  title: "A frame that is not there",
  steps: [{ frame: "settings.off" }, { frame: "settings.gone" }],
};
