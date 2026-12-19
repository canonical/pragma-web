export interface CodeSnippetProps {
  /** A grammar name or alias such as "ts", "html" or "sh". */
  language: string;
  /** A file name or path to show above the source. Its extension names the language when none is given. */
  filename: string;
  /** Number the lines in a gutter that stays in place while long lines scroll. */
  lineNumbers: boolean;
  /** The source to show. Leave empty to read the element's own text. */
  code: string;
}
