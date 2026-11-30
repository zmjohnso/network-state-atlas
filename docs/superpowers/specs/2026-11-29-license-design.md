# License

## Intent

Say clearly what others may do with the atlas. The repo is public without a license, so reuse is not clearly allowed. The setup must still work when anyone can fork it, with income later coming from the domain, traffic and fresh data. Easy, credited reuse helps more people find ways out and can send them back here.

## Goals

- Code under MIT, community data under CC BY 4.0.
- A person reusing either, from the repo or the site, can tell which terms apply and how to credit.
- Community submissions arrive on the same terms.

## Non-goals

- Non-commercial or share-alike terms, contributor agreements, or trademark registration.
- Licensing other people's material: community names, logos and their own words, map tiles, and libraries.
- A data download or API.

## Anti-goals

It has failed if we claim to license text that is not ours, if a reuser cannot tell what covers the data, or if GitHub no longer identifies the code license.

## Approaches

1. **MIT and CC BY 4.0 (chosen).** Credit required for data. Others may keep improvements private. Chosen for easy reuse with links back.
2. **AGPL-3.0 and CC BY-SA 4.0.** Copies must share changes, but some people and companies will not reuse it.
3. **MIT and CC0.** Easiest reuse, with no required credit for data.

## What changes

| Where | Content |
|---|---|
| `LICENSE` | Standard MIT text, `Copyright (c) 2026 Zachary Johnson` |
| `src/lib/data/LICENSE` | Official CC BY 4.0 legal text, copied unchanged from creativecommons.org |
| `package.json` | `"license": "MIT"` |
| `README.md` | A License section (below) |
| About page | Data is CC BY 4.0 with a link and the credit line; code is MIT with a link to the repo |
| Submit page | A line beside the submit button: by submitting you agree your own writing may be published under CC BY 4.0, and that you may share it. Community names, taglines and quoted words stay with their owners |

The README License section says:

- `src/lib/data/communities.json` is CC BY 4.0. Everything else is MIT, apart from the exclusions below.
- Credit line: `Data from Network State Atlas (https://networkstateatlas.com), CC BY 4.0`.
- Not included: the Network State Atlas name, `favicon.ico` and `og-image.png`; community names, logos and quoted words, including taglines, which belong to their owners; map tiles from OpenStreetMap.
- Contributions to the data or code are accepted on the same terms.

## Checking the descriptions first

Whether any `description`, `joinInfo` or route `summary` copies a community's wording is unchecked. Before the data license is merged:

- Compare each against the pages the entry links to, using only the page-fetching tool. No browser rendering, downloads or following further links.
- At the first sign of spam, hijacking or certificate trouble, stop fetching that site and report it.
- Rewrite copied passages in our own words without adding claims. Short names and plain facts can stay.
- Record which entries could not be checked and report them. The owner decides what to do with those.

This cannot prove that no text was copied from elsewhere.

## Done when

- GitHub shows MIT for the repo.
- `LICENSE` and the data license match the official texts.
- About and Submit show the notices, and `npm run validate`, `npm test`, `npm run check` and `npm run build` pass.
- The description check has a result for every entry.

## Left to the builder

Exact wording and placement of the notices.
