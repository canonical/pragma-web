/** Every root of a page: its document, and each shadow root inside it. */
const listRoots = (root: Document | ShadowRoot): (Document | ShadowRoot)[] => [
  root,
  ...[...root.querySelectorAll("*")].flatMap(({ shadowRoot }) =>
    shadowRoot === null ? [] : listRoots(shadowRoot),
  ),
];

/** The link a press landed in, through any shadow root around it. */
const findLink = (event: Event): HTMLAnchorElement | undefined =>
  event
    .composedPath()
    .find(
      (node): node is HTMLAnchorElement =>
        "matches" in node && (node as Element).matches("a[href]"),
    );

/** Whether a press asks the browser for something else than to follow. */
const isModified = (event: MouseEvent): boolean =>
  event.button !== 0 ||
  event.altKey ||
  event.ctrlKey ||
  event.metaKey ||
  event.shiftKey;

/** The query a form sends: its fields as they stand, and what sent it. */
const spellForm = (
  form: HTMLFormElement,
  submitter: HTMLElement | null,
): string => {
  const query = new URLSearchParams();
  for (const [key, value] of new FormData(form, submitter)) {
    query.append(key, String(value));
  }
  return query.toString();
};

/**
 * Follow every link and form of a framed page within its frame. The address
 * each leads to is the example's and no server answers it, so the frame never
 * goes there: whoever drew the page is handed the query instead. A link to a
 * place in the page and a press with a modifier key are left to the browser.
 * Story-only.
 *
 * @param page - The framed page, whole. It takes its listeners with it.
 * @param follow - Shows the page at a query.
 * @note Impure: listens on the page.
 */
export default function followWithinFrame(
  page: Document,
  follow: (query: string) => void,
): void {
  page.addEventListener("click", (event) => {
    const link = findLink(event);
    if (
      link === undefined ||
      isModified(event) ||
      link.getAttribute("href")?.startsWith("#") === true
    ) {
      return;
    }
    event.preventDefault();
    follow(new URL(link.href).search.slice(1));
  });
  // A submit stays in the shadow root its form is in, where a click leaves it.
  for (const root of listRoots(page)) {
    root.addEventListener("submit", (event) => {
      const { target, submitter } = event as SubmitEvent;
      event.preventDefault();
      follow(spellForm(target as HTMLFormElement, submitter));
    });
  }
}
