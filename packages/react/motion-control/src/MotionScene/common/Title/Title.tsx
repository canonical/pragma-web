import { useState } from "react";
import type { TitleProps } from "./types.js";

/**
 * The title's row of a scene: what it is, its title as a link to itself, what it is about, and three dots that
 * open the menu of what else a reader can do with it.
 */
const Title = ({
  scene,
  words,
  onSave,
  onExportSlide,
  loop,
  onLoop,
}: TitleProps) => {
  const [open, setOpen] = useState(false);
  const [recorded, setRecorded] = useState<number>();
  const save = (): void => {
    setOpen(false);
    setRecorded(0);
    void onSave(setRecorded)
      // A recording can fail where a page may not draw to a canvas. The reader gets the dots back; whoever
      // looks at the console gets the reason.
      .catch((error: unknown) => {
        console.error("motion: the scene could not be recorded.", error);
      })
      .finally(() => setRecorded(undefined));
  };
  return (
    <>
      <span className="mo-kind">{scene.clip ? words.clip : words.scene}</span>
      <span className="mo-head">
        <a className="mo-title" href={`#${scene.id}`}>
          {scene.title}
        </a>
        <span className="mo-about">
          {scene.about ? ` · ${scene.about.kind}: ${scene.about.name}` : ""}
        </span>
      </span>
      <span className="mo-opt">
        <button
          type="button"
          className="mo-more"
          title={recorded === undefined ? words.more : words.recording}
          aria-label={words.more}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {recorded === undefined ? "⋮" : `${Math.round(recorded * 100)}%`}
        </button>
        <span className="mo-menu" hidden={!open}>
          <button type="button" className="mo-gif" onClick={save}>
            {words.gif}
          </button>
          <button
            type="button"
            className="mo-slide-export"
            onClick={() => {
              setOpen(false);
              onExportSlide();
            }}
          >
            Export slide…
          </button>
          {/* The menu stays open, so the reader sees the entry change. */}
          <button
            type="button"
            className="mo-loop"
            aria-pressed={loop}
            onClick={() => onLoop(!loop)}
          >
            {words.loop}
          </button>
        </span>
      </span>
    </>
  );
};

export default Title;
