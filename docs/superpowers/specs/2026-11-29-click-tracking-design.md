# Click tracking

## Intent

Keep a record that the atlas sends people to communities, so it can later be shown to a community or sponsor. This is the base for earning money later. Clicks that are not recorded now cannot be recovered.

It must not make exit harder: links open as they do today, and each record says nothing about the person.

## Goals

- Record clicks on the counted links, per community and kind of link.
- Let a community confirm referrals in its own analytics.
- Keep totals beyond the 6 months that Umami's free plan retains.

## Non-goals

- Sponsorship, payments or any change to ordering. Sponsorship, when designed, is labelled and never affects a route's order or check status.
- A public stats page, a server, a redirect address or a database.
- Umami performance, error tracking, session replay or goals.
- A paid Umami plan or its API.

## Anti-goals

It has failed if a link stops working or opens late, if a visitor can no longer see where a link goes, or if anything about the person is recorded with a click.

## Approaches

1. **Umami click attributes.** Least code, but middle-clicks are not counted, because Umami's script listens only for `click`.
2. **Our own click recorder (chosen).** Catches clicks and middle-clicks and sends the event to Umami. A little more code, in one testable place. Chosen because the counts are the evidence.
3. **Redirect through our own address.** Harder for ad blockers to hide, but needs a server and database, invites bot counts, can break links and hides the destination.

## What is counted

| Link | Counted | Tagged |
|---|---|---|
| Website, on a community profile (both the button and the link in the list) | `website` | yes |
| Twitter, Discord, Telegram, GitHub on a profile | `twitter`, `discord`, `telegram`, `github` | no |
| Route "Source" link, on Ways out and on profiles | `route`, with its commitment level | yes |
| Suggest an edit, map credits, About, Submit, internal links | no | no |

## The event

- Name: `outbound-click`.
- Data: `community` (slug), `kind` (as in the table) and, for routes only, `level` (`online`, `try`, `stay`, `relocate`).
- Nothing else is added. Umami records the page it happened on.
- Each click uses 3 or 4 of the 100K monthly events (the event plus each data property).

## Behaviour

- Count a normal click, including Ctrl, Cmd and Shift clicks and keyboard activation, and a middle-click. A right-click records nothing, and "open in new tab" from the menu is not counted.
- Send through `window.umami.track`. If it is missing or fails, do nothing: never delay or cancel the link.
- Do not also add `data-umami-event` attributes, which would count a click twice.

## Tagging

- Add `utm_source=networkstateatlas.com` to website and route URLs, keeping the rest of the URL.
- A URL that already has `utm_source` is left unchanged.
- The tag is in the prerendered HTML, so it works without our script. Data in `communities.json` and the page's structured data stay untagged.

## Counting only the real site

Set `data-domains="networkstateatlas.com,www.networkstateatlas.com"` on the Umami script tag. Both hostnames serve the site without redirecting; `network-state-atlas.pages.dev` also does and must not be counted.

## Keeping history

- Once a month, the owner exports the previous month from the Umami dashboard and saves it in a private folder, never in this public repo.
- A short note in the repo says how to do this and how to exclude your own visits (`localStorage.setItem('umami.disabled', 1)` in each browser).
- Checked against an export of 2026-10-30 to 2026-11-29: the free plan downloads `website_event.csv`, `session_data.csv` and `event_data.csv`. `event_data.csv` has `event_id`, `event_name`, `data_key`, `string_value` and `created_at`, enough to count clicks per community. It held no rows, since no events are recorded yet, so confirm with real clicks after release.
- `website_event.csv` holds per-visit details such as country, city and browser, another reason to keep exports private.

## Done when

- Tests cover tagging: no query, existing query, hash, existing `utm_source`.
- A browser check, with `window.umami` stubbed, shows one event with the right data for a click and a middle-click, none for a right-click, and a working link when `window.umami` is absent.
- The built pages contain tagged website and route links, untagged social links, and the `data-domains` value.
- `npm run validate`, `npm test`, `npm run check` and `npm run build` pass.
- After release, the owner clicks a link in a browser without the exclusion and sees the event, with its data, in Umami. Real events cannot be tested locally because of `data-domains`.

## Left to the builder

File and function names, and how the shared piece attaches to links.
