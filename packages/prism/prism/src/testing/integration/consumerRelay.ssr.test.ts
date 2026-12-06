/**
 * A site compiles the engine's fragments with its own relay-compiler, from
 * the built package, as the README tells it to. This test is that site: a
 * project in a temporary folder with the package's built `graphql` folder
 * where `node_modules` would hold it, the contract with slots as its
 * schema, and the relay config the README shows.
 */

import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSchema, extendSchema, parse, printSchema } from "graphql";
import { afterEach, describe, expect, it } from "vitest";

// Vitest runs each package's tests from the package's own folder.
const packageRoot = process.cwd();
const require = createRequire(join(packageRoot, "package.json"));
const built = join(packageRoot, "dist/esm/lib");
const compiler = join(packageRoot, "node_modules/.bin/relay-compiler");
const read = (path: string): string => readFileSync(path, "utf8");
const contract = read(
  require.resolve("@canonical/prism-contract/schema/contract.graphql"),
);
const extension = (name: string): string =>
  read(join(packageRoot, "src/testing/schema", name));

/** The site's page, spreading every projection's fragment. */
const page = `import { graphql } from "react-relay";

void (() => graphql\`
  query PageQuery($id: ID!) {
    node(id: $id) {
      ...PrismChip_node
      ...PrismRow_node
      ...PrismCard_node
      ...PrismPageHeader_node
    }
  }
\`);
`;

/**
 * The built folders must exist and be newer than every source they come
 * from, or this test would pass against a stale build.
 */
function assertBuilt(): void {
  for (const folder of ["graphql", "searchQuery"]) {
    const sources = join(packageRoot, "src/lib", folder);
    const newestSource = Math.max(
      ...readdirSync(sources)
        .filter((name) => name.endsWith(".ts"))
        .map((name) => statSync(join(sources, name)).mtimeMs),
    );
    const builtFolder = join(built, folder);
    const oldestBuilt = existsSync(builtFolder)
      ? Math.min(
          ...readdirSync(builtFolder)
            .filter((name) => name.endsWith(".js"))
            .map((name) => statSync(join(builtFolder, name)).mtimeMs),
        )
      : Number.NEGATIVE_INFINITY;

    if (!(oldestBuilt >= newestSource)) {
      throw new Error(
        `dist/esm/lib/${folder} is missing or older than its sources: run bun run build first`,
      );
    }
  }
}

const folders: string[] = [];

afterEach(() => {
  for (const folder of folders.splice(0)) {
    rmSync(folder, { recursive: true, force: true });
  }
});

/**
 * Lay out a site with the engine's built folders under `node_modules`, the
 * schema given, and the relay config of the README, then compile it.
 */
function compileSite({
  engineFolders,
  extensions,
}: {
  readonly engineFolders: readonly string[];
  readonly extensions: readonly string[];
}): { readonly ok: boolean; readonly output: string; readonly root: string } {
  assertBuilt();

  const root = mkdtempSync(join(tmpdir(), "prism-site-"));
  folders.push(root);
  const engine = "node_modules/@canonical/prism/dist/esm/lib";

  mkdirSync(join(root, "src"), { recursive: true });
  writeFileSync(join(root, "src/Page.ts"), page);
  for (const folder of engineFolders) {
    cpSync(join(built, folder), join(root, engine, folder), {
      recursive: true,
    });
  }
  writeFileSync(
    join(root, "schema.graphql"),
    printSchema(
      extendSchema(
        buildSchema(contract),
        parse(extensions.map(extension).join("\n")),
      ),
    ),
  );
  writeFileSync(
    join(root, "relay.config.json"),
    JSON.stringify({
      sources: Object.fromEntries([
        ["src", "site"],
        ...engineFolders.map((folder) => [`${engine}/${folder}`, "site"]),
      ]),
      excludes: ["**/__generated__/**"],
      projects: {
        site: {
          schema: "schema.graphql",
          language: "typescript",
          eagerEsModules: true,
          output: "src/__generated__",
          schemaConfig: {
            nodeInterfaceIdField: "uri",
            nodeInterfaceIdVariableName: "id",
          },
        },
      },
    }),
  );

  try {
    const output = execFileSync(compiler, ["relay.config.json"], {
      cwd: root,
      encoding: "utf8",
      stdio: "pipe",
    });
    return { ok: true, output, root };
  } catch (error) {
    const { stdout = "", stderr = "" } = error as {
      stdout?: string;
      stderr?: string;
    };
    return { ok: false, output: `${stdout}${stderr}`, root };
  }
}

describe("a site compiling the engine's fragments from the built package", () => {
  it("compiles them against the contract with slots, and no search field", () => {
    const { ok, output, root } = compileSite({
      engineFolders: ["graphql"],
      extensions: ["slots.graphql"],
    });

    expect(output).not.toMatch(/error/i);
    expect(ok).toBe(true);
    expect(
      existsSync(join(root, "src/__generated__/PageQuery.graphql.ts")),
    ).toBe(true);
  });

  it("compiles the search query too, once the schema has the search field", () => {
    const { ok, root } = compileSite({
      engineFolders: ["graphql", "searchQuery"],
      extensions: ["slots.graphql", "search.graphql"],
    });

    expect(ok).toBe(true);
    expect(
      existsSync(join(root, "src/__generated__/PrismSearchQuery.graphql.ts")),
    ).toBe(true);
  });

  it("cannot compile the search query without the search field, which is why it sits apart", () => {
    const { ok, output } = compileSite({
      engineFolders: ["graphql", "searchQuery"],
      extensions: ["slots.graphql"],
    });

    expect(ok).toBe(false);
    expect(output).toContain("search");
  });
});
