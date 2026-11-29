# Ways in: browsing exit options by commitment

Status: approved 2026-11-28, including the items marked *(proposed)*.

## Design principle
**Build an app that makes exit easier.** This is the site's fundamental principle; judge every choice here and in later changes against it.

## Intent
The visitor is curious, has chosen exit over voice (Hirschman), and wants to see which exits exist. The atlas should answer: **where could I go, what would it ask of me, and is it real?**

The first thing they narrow by is **commitment**. Popup city dates are one part of this, as the cheapest way to try an exit.

How it differs: [ns.com/dashboard](https://ns.com/dashboard) lists societies, [Free Cities](https://free-cities.org/projects?view=list) groups projects by type and stage, and [xyz.city](https://xyz.city/pop-up-villages) lists popup villages with dates. In the pages read on 2026-11-28, none organized options by commitment or showed when each claim was last checked.

## Goals
- A visitor can see real routes at each commitment level, each with a source and a check date.
- One community can offer several routes.
- Popup dates appear as dated routes.
- Unresearched and inactive entries are never presented as verified options.

## Non-goals (this version)
Group chat or other social features (hoped for later), filtering by what you are leaving, a time-slider map, calendar export, alerts, accounts, changes to the submit form, replacing the map as the home page.

## Anti-goals
Another undifferentiated list. Claims without sources. A calendar that looks empty.

## Approaches considered
| Approach | Trade-off | Result |
|---|---|---|
| 1. One level per community | Fastest to research; hides cheaper routes and needs a separate structure for dates | Rejected |
| 2. A list of routes per community | More research; handles several routes and dates together | **Chosen** |
| 3. The same list in a separate file | Dates easier to edit; two files to keep in step | Rejected |

## Levels
| Key | Label | Meaning |
|---|---|---|
| `online` | Join online | Take part without going anywhere |
| `try` | Try it | Temporary, up to 6 weeks (42 days) |
| `stay` | Stay a while | Temporary, longer than 6 weeks |
| `relocate` | Relocate | Open-ended move |

## Data *(proposed)*
Each community gains an optional `ways` list in `communities.json`.

| Field | Required | Meaning |
|---|---|---|
| `level` | yes | One of the keys above |
| `summary` | yes | What you do and what it asks of you, including cost or approval if published |
| `url` | yes | The page that supports the claim and where to act |
| `checked` | yes | Date that page was read, `YYYY-MM-DD` |
| `start`, `end` | no | Both or neither, only on `try` and `stay` |
| `place` | no | Where it happens, if different from the community's location |

Validation additions: the rules above, `end` on or after `start`, and a dated route's length must fit its level (counting both end days).

## Screens *(proposed)*
**New page `/ways-out`**, in the header navigation and sitemap. Four sections in level order: columns on wide screens, stacked on phones. One card per route:

```
Edge City                         [Popup City]
Seven-night village in Bhutan
Mar 23 to 30, 2027 · Paro and Thimphu
Source · checked Nov 28, 2026
```

- Order within a section: happening now and upcoming by start date, then undated by name, then past by most recent.
- Past routes stay, labelled "Last held <month year>". They show a track record.
- "Past" and "happening now" are worked out in the visitor's browser, so a static build does not go stale. Until the browser supplies the date, the build date is used to list and label editions that had already ended; nothing is labelled current from it.
- A route checked more than 12 months ago is labelled "Not checked recently".
- Below the sections: "Not yet mapped", naming active and forming communities that have no routes.
- An empty section says nothing has been mapped yet.

**Profile page:** when a community has routes, a "Ways in" list replaces the join instructions paragraph. The website button stays.

**Inactive communities:** left off `/ways-out`. Directory cards and map popups label them "Inactive".

**Header:** the new link must fit on a 375px screen without sideways scrolling.

## First research pass
18 entries: the 9 popup cities not marked inactive, and Próspera, Auroville, Findhorn, Damanhur, Christiania, Twin Oaks, Dancing Rabbit, Common Ground and Peñadexo. A route is added only if its page was actually read; search summaries are not enough. The rest follow later.

## Constraints
SvelteKit, static prerendering, no backend, data in the repo and validated in CI. Builds on pull requests #1 and #2.

## Verification
Validator tests for each new rule. Browser checks for section order, date labels (past, current, future), inactive exclusion and labels, the profile list, and the phone-width header.

## Left to the builder
Component breakdown, styling, and wording not specified above.
