import readGroup from "./readGroup.js";

/**
 * Read the TSDoc block right before a name's exported declaration in one
 * source text, or its declaration when a default export at the end of the
 * text names it, alone or in a call: an empty string when the declaration has none, null when the
 * text does not declare the name.
 */
export default function readDeclarationDoc(
  source: string,
  name: string,
): string | null {
  const escaped = name.replace(/\$/g, "\\$");
  const exportsAtEnd = new RegExp(
    `\\nexport default (?:[\\w$.]+\\()?${escaped}\\)?;`,
  ).test(source);
  const declaration = new RegExp(
    `(?:^|\\n)((?:[ \\t]*/\\*\\*(?:(?!\\*/)[\\s\\S])*\\*/\\s*)?)${exportsAtEnd ? "" : "export (?:default )?"}(?:declare )?(?:async )?(?:function\\*?|const|let|class|abstract class|type|interface|enum) ${escaped}(?![\\w$])`,
  );
  const match = declaration.exec(source);
  if (match === null) {
    return null;
  }
  return readGroup(match, 1).trim();
}
