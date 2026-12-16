# Finding a page in the menu

Search checks menu titles, IDs and ancestor paths. It includes collapsed branches. The menu keeps the query exactly as typed.

| Try in Storybook | First result | Why |
| --- | --- | --- |
| `PC` | Plan Chart | Exact ID |
| `PlCh` | Plan Chart | Prefixes at two word starts |
| `102 MoFr` | Motion frames | Desk number and page initials with partial words |
| `101 spcn` | F9 · Spacing units | Ordered letters with omissions |
| `Pragam` | Pragma | Adjacent letters swapped |
| `103 VS` | Visual Styles | Initials within Pragma |

## Ranking rules

1. A full ID or title wins. Accents, punctuation and case are folded for that comparison.
2. Capitals signal word starts. `PC` favors Plan Chart and PlanChart ahead of plan chart and the interior letters in Upcycle. An acronym such as API counts as a word in APIClient. Lowercase `pc` favors a contiguous match.
3. Literal prefixes outrank interior substrings. One letter only matches word starts. Numeric terms stay literal.
4. A word of four or more letters can have one missing, extra, swapped or substituted letter. Short abbreviations also match adjacent initials. Three or more letters can skip small gaps in order.
5. Every term must match. A path can narrow the results when at least one term identifies the destination. An ancestor alone never expands into a list of all its children.
6. When relevance ties, prefer the current top-level branch, then the order in the menu.
