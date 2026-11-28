import { describe, expect, it, vi } from "vitest";
import {
  createPresentation,
  type Persistor,
} from "../src/lib/presentation/index.js";
import createDeferred from "./createDeferred.js";
import createStandInPersistor from "./createStandInPersistor.js";
import flushPreferences from "./flushPreferences.js";
import installFakeClock from "./installFakeClock.js";
import observeUntilFinished from "./observeUntilFinished.js";

describe("flushPreferences", () => {
  it("sends the gathering writes and waits for each to settle", async () => {
    installFakeClock(["setTimeout", "clearTimeout"]);
    const answer = createDeferred<{ readonly status: "saved" }>();
    let settled = false;
    const writes = vi
      .fn<Persistor["patchPresentation"]>()
      .mockImplementation(() => {
        answer.resolve({ status: "saved" });
        return answer.promise.then((result) => {
          settled = true;
          return result;
        });
      });
    const presentation = createPresentation({
      store: createStandInPersistor({ patchPresentation: writes }),
    });
    observeUntilFinished(presentation);
    presentation.arrange({ "table.t.width.name": 120 });
    expect(writes).not.toHaveBeenCalled();
    await flushPreferences(writes);
    expect(writes).toHaveBeenCalledTimes(1);
    expect(settled).toBe(true);
  });
});
