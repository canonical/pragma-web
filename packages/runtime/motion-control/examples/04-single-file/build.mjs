// Builds clip.html: one self-contained file with a clip in it. No requests, no server, no dependencies at run time.
// Send it, attach it to a ticket, or publish it anywhere that takes one HTML file.
//
//   bun run build && node examples/04-single-file/build.mjs [scene id]
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const read = (path) => readFileSync(join(here, path), "utf8");
const scene = process.argv[2] ?? "add";

// A closing script tag inside inlined code would end the script early.
const inline = (code) => code.replace(/<\/script/g, "<\\/script");

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>motion · ${scene}</title>
<style>${read("../../dist/motion.css")}</style>
<style>${read("../shared/demo.css")}</style>
</head>
<body>
<div id="clips"></div>
<div id="frames" hidden></div>
<script>${inline(read("../shared/demo.js"))}</script>
<script>${inline(read("../../dist/motion.global.js"))}</script>
<script>
document.getElementById("frames").innerHTML = DEMO.framesHtml;
window.mounted = Motion.mountScenes({ scenes: DEMO.scenes, into: document.getElementById("clips"), profile: DEMO.profile, solo: ${JSON.stringify(scene)}, embedded: window.parent !== window });
</script>
</body>
</html>
`;
writeFileSync(join(here, "clip.html"), html);
console.log(
  `examples/04-single-file/clip.html (${(html.length / 1024).toFixed(0)} KB), scene ${scene}`,
);
