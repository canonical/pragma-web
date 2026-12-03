// Serves the repository on http://localhost:4173 so the examples can import modules and load iframes.
//   bun run examples
import { join, normalize } from "node:path";

const root = join(import.meta.dir, "..");
const server = Bun.serve({
  port: Number(process.env.PORT ?? 4173),
  async fetch(request) {
    const path = normalize(decodeURIComponent(new URL(request.url).pathname));
    const file = Bun.file(
      join(root, path.endsWith("/") ? `${path}index.html` : path),
    );
    return (await file.exists())
      ? new Response(file)
      : new Response("Not found", { status: 404 });
  },
});
console.log(`examples: http://localhost:${server.port}/examples/`);
