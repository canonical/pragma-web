import type { Scene } from "@canonical/motion-control";
import { html } from "lit";

/** Swipe a task to complete it and leave Undo in its place. */
export const slide: Scene = {
  id: "remove",
  title: "Sliding a row away",
  steps: [
    {
      frame: "list",
      hold: 1000,
      say: "The bakery pickup is selected.",
      cut: "none",
    },
    {
      do: "slide",
      on: ".focus",
      to: "end",
      depth: "deep",
      ms: 1100,
      say: "A slide all the way to the end.",
    },
    {
      frame: "done",
      hold: 2200,
      say: "Task completed. Undo stays in place.",
      cut: "none",
    },
  ],
};

const tasks = [
  "Return the library books before noon",
  "Pick up a roll of wrapping paper",
  "Buy candles and a box of matches",
  "Collect the birthday cake",
  "Bring the folding chairs upstairs",
  "Set the table for eight",
];
const detail = "Rose Street Bakery · 11:30";
const note =
  "Show order 382 at the counter. Keep the box flat on the way home.";

export function board(completed = false) {
  return html`<div style="display:grid;grid-template-columns:minmax(0,1fr);height:100%;box-sizing:border-box;font:15px/1.5 var(--typography-font-family-default,system-ui);color:light-dark(#0d2417,#eef6ed);background:light-dark(#f6f8f3,#16231b);border:1px solid light-dark(#d5ddd3,#405548)">
    <div style="display:flex;justify-content:space-between;padding:16px">
      <strong>■　 To-do</strong><span>List ▾</span>
    </div>
    <div style="margin:22px 16px 8px;color:light-dark(#5d7065,#b1c8b7);font-size:13px">≡　 SATURDAY · ${completed ? 5 : 6} OPEN</div>
    ${tasks.map((task, i) =>
      i === 3
        ? html`<div class="focus" style="padding:14px 16px 14px 48px;background:light-dark(#dfe4db,#2a4133);margin:8px 0">
      ${
        completed
          ? html`<div>✓　Task completed</div><div style="color:light-dark(#5d7065,#b1c8b7)">${task}</div><strong>Undo</strong>`
          : html`
        <span style="float:left;margin-left:-32px">4</span>
        <div>${task}</div>
        <div style="color:light-dark(#5d7065,#b1c8b7)">${detail}</div>
        <div style="margin-top:4px">Open　 Snooze　 Done</div>`
      }
    </div>`
        : html`<div style="display:grid;grid-template-columns:2rem 1fr;padding:6px 16px">
      <span style="color:light-dark(#5d7065,#b1c8b7)">${i + 1}</span><span>${task}</span>
    </div>`,
    )}
    <div style="border-top:1px solid light-dark(#d5ddd3,#405548);margin-top:12px;padding:14px 16px">
      <strong>Add</strong>　 Write a task
    </div>
  </div>`;
}

export function drawings() {
  return html`<div data-frame="list">${board()}</div><div data-frame="done">${board(true)}</div>`;
}

export function taskDetail() {
  return html`<div style="display:grid;gap:16px;background:light-dark(#f6f8f3,#16231b);color:light-dark(#0d2417,#eef6ed);font:16px/1.5 var(--typography-font-family-default,system-ui);padding:20px;border:1px solid light-dark(#d5ddd3,#405548)">
    <small>←　 To-do › Saturday › 4</small>
    <strong>${tasks[3]}</strong>
    <span>${detail}</span>
    <span style="color:light-dark(#5d7065,#b1c8b7)">${note}</span>
    <span>Snooze　 Edit　 Done</span>
  </div>`;
}

export const wideBoard = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Saturday errands</title>
<style>
*{box-sizing:border-box}
html{color-scheme:light dark}body{margin:0;color:light-dark(#0d2417,#eef6ed);background:light-dark(#f6f8f3,#16231b);font:16px/24px system-ui}
header,footer{padding:16px 20px;display:flex;justify-content:space-between}
main{display:grid;grid-template-columns:2fr 1fr}
section,aside{padding:12px 0}
aside{padding-inline:24px;border-left:1px solid light-dark(#d5ddd3,#405548)}
p{margin:0;padding:10px 24px}
aside p{padding:12px 0}
.focus{background:light-dark(#dfe4db,#2a4133)}
small{display:block;color:light-dark(#5d7065,#b1c8b7);font-size:14px;line-height:24px}
footer{border-top:1px solid light-dark(#d5ddd3,#405548)}
</style></head>
<body><header><strong>■　 To-do</strong><span>List　 Calendar　 Completed</span></header>
<main><section>
<p><small>SATURDAY · 6 OPEN</small></p>
${tasks.map((task, i) => `<p class="${i === 3 ? "focus" : ""}">${i + 1}　　 ${task}</p>`).join("")}
</section>
<aside><p><strong>Details</strong>　 Notes　 History</p>
<p>${detail}</p>
<p><small>${note}</small></p>
<p>Snooze　 Edit　 Done</p></aside></main>
<footer><span>Add　　 Write a task</span></footer></body></html>`;
