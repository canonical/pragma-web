/** Sets, or with `undefined` removes, a cookie for the document under test. */
export default function setCookie(name: string, value: string | undefined) {
  // biome-ignore lint/suspicious/noDocumentCookie: jsdom has no Cookie Store API; the preference hooks read document.cookie
  document.cookie =
    value === undefined
      ? `${name}=; path=/; max-age=0`
      : `${name}=${value}; path=/`;
}
