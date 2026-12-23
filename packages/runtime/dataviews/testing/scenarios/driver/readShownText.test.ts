// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import attachMarkup from "./attachMarkup.js";
import readShownText from "./readShownText.js";

describe("readShownText", () => {
  it("reads what the page shows, in shadow roots too, and nothing hidden", () => {
    const page = attachMarkup(
      "<p>One</p><p hidden>Two</p><style>b{}</style><details><summary>More</summary>Three<b>Four</b></details><div><template>Five</template></div><!-- Six -->",
    );
    const notice = document.createElement("noscript");
    notice.textContent = "Seven";
    page.append(notice);
    expect(readShownText(page).split(/\s+/).filter(Boolean)).toEqual([
      "One",
      "More",
      "Five",
      "Seven",
    ]);
  });

  it("reads what a slot was given in its place, and nothing no slot takes", () => {
    const page = attachMarkup(
      '<div><b slot="end">Three</b><i>Lost</i><template>One <slot name="mid">Two</slot> <slot name="end">none</slot></template></div>',
    );
    expect(readShownText(page).trim().split(/\s+/)).toEqual([
      "One",
      "Two",
      "Three",
    ]);
  });

  it("reads one line of text as one, however many nodes it is in", () => {
    const page = attachMarkup("<p>Showing </p><b>out</b>");
    page.querySelector("p")?.append("1", document.createComment(""), "–", "2");
    expect(readShownText(page)).toContain("Showing 1–2 ");
  });

  it("leaves out what is only announced", () => {
    const page = attachMarkup(
      '<p role="status">2 options</p><div class="ds data-views-announcer"><p>Sorted.</p></div>',
    );
    expect(readShownText(page).trim()).toBe("2 options");
  });
});
