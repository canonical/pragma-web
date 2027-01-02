import { describe, expect, it } from "vitest";
import parseGitDiff from "./parseGitDiff.js";

const header = `diff --git a/query.sql b/query.sql
index 1111111..2222222 100644
--- a/query.sql
+++ b/query.sql`;

const parseLines = (diff: string) =>
  parseGitDiff(diff).flatMap((file) =>
    file.hunks.flatMap((hunk) =>
      hunk.lines.map(({ type, content }) => [type, content]),
    ),
  );

describe("parseGitDiff", () => {
  it("keeps the type and the content of each line", () => {
    const diff = `${header}
@@ -1,3 +1,3 @@
 SELECT a
-FROM b
+FROM c

`;

    expect(parseLines(diff)).toEqual([
      ["context", "SELECT a"],
      ["remove", "FROM b"],
      ["add", "FROM c"],
      ["context", ""],
    ]);
  });

  it("keeps changed lines that look like file headers", () => {
    const diff = `${header}
@@ -1,2 +1,2 @@
--- old comment
+++ counter
 SELECT 1;
`;

    expect(parseLines(diff)).toEqual([
      ["remove", "-- old comment"],
      ["add", "++ counter"],
      ["context", "SELECT 1;"],
    ]);
    expect(parseGitDiff(diff)[0].fileChangeState).toBe("modified");
  });

  it("does not take a removed line for the header of an added file", () => {
    const diff = `${header}
@@ -1,2 +1,1 @@
--- /dev/null
 SELECT 1;
`;

    expect(parseGitDiff(diff)[0].fileChangeState).toBe("modified");
  });

  it("reads the headers of every file", () => {
    const diff = `diff --git a/new.sql b/new.sql
new file mode 100644
--- /dev/null
+++ b/new.sql
@@ -0,0 +1 @@
+SELECT 1;
diff --git a/old.sql b/old.sql
deleted file mode 100644
--- a/old.sql
+++ /dev/null
@@ -1 +0,0 @@
-SELECT 2;
`;

    const files = parseGitDiff(diff);

    expect(files.map((file) => file.fileChangeState)).toEqual([
      "added",
      "deleted",
    ]);
    expect(parseLines(diff)).toEqual([
      ["add", "SELECT 1;"],
      ["remove", "SELECT 2;"],
    ]);
  });

  it("does not show the missing newline marker as a line", () => {
    const diff = `${header}
@@ -1,2 +1,2 @@
 SELECT 1;
-SELECT 2;
\\ No newline at end of file
+SELECT 2;
`;

    expect(parseLines(diff)).toEqual([
      ["context", "SELECT 1;"],
      ["remove", "SELECT 2;"],
      ["add", "SELECT 2;"],
    ]);
  });

  it("numbers the lines as they are in the diff text", () => {
    const diff = `${header}
@@ -1,2 +1,2 @@
 SELECT 1;
-SELECT 2;
\\ No newline at end of file
+SELECT 2;
`;

    const [hunk] = parseGitDiff(diff)[0].hunks;

    expect(hunk.lines.map((line) => line.diffLineNumber)).toEqual([6, 7, 9]);
    expect(hunk.positions.diff).toEqual({ start: 6, end: 10 });
  });

  it("gives the same result without a newline at the end of the text", () => {
    const diff = `${header}
@@ -1 +1 @@
-SELECT 1;
+SELECT 2;`;

    expect(parseGitDiff(diff)).toEqual(parseGitDiff(`${diff}\n`));
  });
});
