import convertToCamelCase from "./convertToCamelCase.js";

/** Respells an inline style as a React style object: `"fill:red"` → `{{ fill: "red" }}`. */
export default function formatStyleObject(style: string): string {
  const entries = style
    .split(";")
    .map((declaration) => declaration.trim())
    .filter(Boolean)
    .map((declaration) => {
      const [name = "", ...value] = declaration.split(":");
      return `${convertToCamelCase(name.trim())}: ${JSON.stringify(value.join(":").trim())}`;
    });
  return `{{ ${entries.join(", ")} }}`;
}
