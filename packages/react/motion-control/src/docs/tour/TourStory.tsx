import { useState } from "react";
import { ADD, frames, PROFILE } from "../../testing/fixtures.js";
import TourExample from "./TourExample.js";

/** The tour of the recipe, with the least an application adds: something to open it. */
const TourStory = ({ practice = false }: { practice?: boolean }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Show me how to add a task
      </button>
      <TourExample
        scene={ADD}
        profile={PROFILE}
        practice={practice}
        open={open}
        onClose={() => setOpen(false)}
      >
        {frames}
      </TourExample>
    </>
  );
};

export default TourStory;
