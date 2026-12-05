/**
 * Matches the position a parser message gives in parentheses, such as
 * `(3:1-3:20)`, capturing the line and column where it starts.
 */
export const OPENED_AT = /\((\d+):(\d+)-\d+:\d+\)/;
